import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Property } from '../../property/entities/property.entity';
import { PropertyPhoto } from '../../property/entities/property-photo.entity';
import { PropertyPayment } from '../../property/entities/property-payment.entity';

import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';
import { PaymentMethodEnum } from 'src/common/enums/property/payment-method.enum';

import { FileUploadService } from 'src/common/services/file-upload.service';
import { UpdateOwnerPropertyDto } from '../dto/owner/update-owner-property.dto';
import {
  CreatePropertyPaymentDto,
  UpdatePropertyPaymentDto,
} from '../dto/owner/create-property-payment.dto';

const PHOTO_FOLDER = 'property-application/photos';
const MAX_PHOTOS = 10;
const MAX_PAYMENT_PER_METHOD = 3;

@Injectable()
export class OwnerPropertyService {
  constructor(
    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,

    @InjectRepository(PropertyPhoto, 'property')
    private readonly photoRepo: Repository<PropertyPhoto>,

    @InjectRepository(PropertyPayment, 'property')
    private readonly paymentRepo: Repository<PropertyPayment>,

    private readonly fileUploadService: FileUploadService,
  ) {}

  // =========================================================
  // OWNERSHIP
  // =========================================================
  private async findOwned(userId: string, id: string) {
    const property = await this.propertyRepo.findOne({
      where: { id },
      relations: {
        zone: { location: true },
        pannellums: true,
        propertyPhotos: true,
        propertyPayments: true,
      },
    });
    if (!property) throw new NotFoundException('Property tidak ditemukan');
    if (property.ownerId !== userId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }
    return property;
  }

  private async getGeometry(id: string) {
    const geo = await this.propertyRepo.query(
      `SELECT ST_AsGeoJSON(geometry)::json AS geometry FROM properties WHERE id = $1`,
      [id],
    );
    return geo[0]?.geometry ?? null;
  }

  // =========================================================
  // LIST PROPERTY SAYA
  // =========================================================
  async listMine(userId: string) {
    const props = await this.propertyRepo.find({
      where: { ownerId: userId, status: PropertyStatusEnum.APPROVED },
      relations: { zone: { location: true }, propertyPhotos: true },
      order: { created_at: 'DESC' },
    });

    return props.map((p) => {
      const photos = [...(p.propertyPhotos ?? [])].sort(
        (a, b) => a.order - b.order,
      );
      return {
        id: p.id,
        title: p.title ?? p.displayName ?? p.code ?? 'Property',
        propertyType: p.propertyType,
        availability: p.availability,
        rentalCategories: p.rentalCategories ?? [],
        rentalPrices: p.rentalPrices ?? {},
        rentalPrice: p.rentalPrice ?? null,
        totalUnits: p.totalUnits ?? 1,
        location: p.zone?.location
          ? { id: p.zone.location.id, name: p.zone.location.name }
          : null,
        zone: p.zone ? { id: p.zone.id, name: p.zone.name } : null,
        coverPhoto: photos[0]?.filePath ?? p.photos?.[0] ?? null,
        photosCount: photos.length,
      };
    });
  }

  // =========================================================
  // DETAIL PROPERTY SAYA
  // =========================================================
  async getMine(userId: string, id: string) {
    const p = await this.findOwned(userId, id);
    const geometry = await this.getGeometry(id);

    const photos = [...(p.propertyPhotos ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((x) => ({
        id: x.id,
        filePath: x.filePath,
        caption: x.caption ?? '',
        order: x.order,
      }));

    const payments = [...(p.propertyPayments ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((x) => ({
        id: x.id,
        method: x.method,
        filePath: x.filePath ?? null,
        caption: x.caption ?? null,
        accountNumber: x.accountNumber ?? null,
        bankName: x.bankName ?? null,
        order: x.order,
      }));

    const pannellums = [...(p.pannellums ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((x) => ({
        id: x.id,
        filePath: x.filePath,
        label: x.label,
        order: x.order,
        haov: x.haov,
        vaov: x.vaov,
        voffset: x.voffset,
      }));

    return {
      id: p.id,
      code: p.code ?? null,
      title: p.title ?? null,
      displayName: p.displayName ?? null,
      propertyType: p.propertyType,
      availability: p.availability,
      address: p.address ?? null,
      description: p.description ?? null,
      facilities: p.facilities ?? null,
      highlights: p.highlights ?? [],
      rentalCategories: p.rentalCategories ?? [],
      rentalPrices: p.rentalPrices ?? {},
      totalUnits: p.totalUnits ?? 1,
      // read-only (sudah diverifikasi admin)
      geometry,
      zone: p.zone ? { id: p.zone.id, name: p.zone.name, code: p.zone.code } : null,
      location: p.zone?.location
        ? { id: p.zone.location.id, name: p.zone.location.name }
        : null,
      pannellums,
      // editable owner
      photos,
      payments,
    };
  }

  // =========================================================
  // UPDATE HARGA PER KATEGORI SEWA
  // =========================================================
  async updatePrices(userId: string, id: string, dto: UpdateOwnerPropertyDto) {
    await this.findOwned(userId, id);

    const validCats = Object.values(RentalCategoryEnum) as string[];
    const prices: Record<string, number> = {};
    const categories: RentalCategoryEnum[] = [];

    for (const [key, raw] of Object.entries(dto.rentalPrices ?? {})) {
      if (!validCats.includes(key)) continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n <= 0) continue;
      prices[key] = n;
      categories.push(key as RentalCategoryEnum);
    }

    // Update terbatas (jangan sentuh geometry).
    const set: Record<string, unknown> = {
      rentalPrices: prices,
      rentalCategories: categories,
    };

    if (dto.description !== undefined) {
      set.description = dto.description.slice(0, 300);
    }
    if (dto.facilities !== undefined) {
      set.facilities = dto.facilities;
    }
    if (dto.highlights !== undefined) {
      set.highlights = dto.highlights;
    }
    if (
      dto.totalUnits !== undefined &&
      Number.isFinite(Number(dto.totalUnits)) &&
      Number(dto.totalUnits) >= 1
    ) {
      set.totalUnits = Math.floor(Number(dto.totalUnits));
    }

    await this.propertyRepo
      .createQueryBuilder()
      .update(Property)
      .set(set)
      .where('id = :id', { id })
      .execute();

    return this.getMine(userId, id);
  }

  // =========================================================
  // FOTO GALERI (CRUD owner)
  // =========================================================
  async addPhoto(
    userId: string,
    id: string,
    file: Express.Multer.File | undefined,
    caption?: string,
  ) {
    if (!file) throw new BadRequestException('File foto wajib diupload');
    const p = await this.findOwned(userId, id);

    if ((p.propertyPhotos?.length ?? 0) >= MAX_PHOTOS) {
      throw new BadRequestException(`Maksimal ${MAX_PHOTOS} foto`);
    }

    const filePath = this.fileUploadService.saveFile(file, PHOTO_FOLDER);
    const nextOrder =
      (p.propertyPhotos?.reduce((m, x) => Math.max(m, x.order), -1) ?? -1) + 1;

    const photo = this.photoRepo.create({
      property: { id } as Property,
      filePath,
      caption: caption?.slice(0, 150),
      order: nextOrder,
    });
    await this.photoRepo.save(photo);

    return this.getMine(userId, id);
  }

  private async findOwnedPhoto(userId: string, id: string, photoId: string) {
    const photo = await this.photoRepo.findOne({
      where: { id: photoId },
      relations: { property: true },
    });
    if (!photo || photo.property?.id !== id) {
      throw new NotFoundException('Foto tidak ditemukan');
    }
    if (photo.property.ownerId !== userId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }
    return photo;
  }

  async updatePhotoCaption(
    userId: string,
    id: string,
    photoId: string,
    caption: string,
  ) {
    const photo = await this.findOwnedPhoto(userId, id, photoId);
    photo.caption = (caption ?? '').slice(0, 150);
    await this.photoRepo.save(photo);
    return this.getMine(userId, id);
  }

  async deletePhoto(userId: string, id: string, photoId: string) {
    const photo = await this.findOwnedPhoto(userId, id, photoId);
    this.fileUploadService.deleteFile(photo.filePath);
    await this.photoRepo.remove(photo);
    return this.getMine(userId, id);
  }

  // =========================================================
  // OPSI PEMBAYARAN (QRIS / REKENING)
  // =========================================================
  async addPayment(
    userId: string,
    id: string,
    dto: CreatePropertyPaymentDto,
    file?: Express.Multer.File,
  ) {
    const p = await this.findOwned(userId, id);

    const sameMethod = (p.propertyPayments ?? []).filter(
      (x) => x.method === dto.method,
    );
    if (sameMethod.length >= MAX_PAYMENT_PER_METHOD) {
      throw new BadRequestException(
        `Maksimal ${MAX_PAYMENT_PER_METHOD} ${dto.method}`,
      );
    }

    let filePath: string | undefined;

    if (dto.method === PaymentMethodEnum.QRIS) {
      if (!file) throw new BadRequestException('Foto QRIS wajib diupload');
      filePath = this.fileUploadService.saveFile(file, PHOTO_FOLDER);
    } else {
      if (!dto.accountNumber?.trim() || !dto.bankName?.trim()) {
        throw new BadRequestException('Nomor rekening & nama bank wajib diisi');
      }
    }

    const nextOrder =
      (sameMethod.reduce((m, x) => Math.max(m, x.order), -1) ?? -1) + 1;

    const payment = this.paymentRepo.create({
      property: { id } as Property,
      method: dto.method,
      filePath,
      caption: dto.caption?.slice(0, 150),
      accountNumber: dto.accountNumber?.trim(),
      bankName: dto.bankName?.trim(),
      order: nextOrder,
    });
    await this.paymentRepo.save(payment);

    return this.getMine(userId, id);
  }

  private async findOwnedPayment(
    userId: string,
    id: string,
    paymentId: string,
  ) {
    const payment = await this.paymentRepo.findOne({
      where: { id: paymentId },
      relations: { property: true },
    });
    if (!payment || payment.property?.id !== id) {
      throw new NotFoundException('Opsi pembayaran tidak ditemukan');
    }
    if (payment.property.ownerId !== userId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }
    return payment;
  }

  async updatePayment(
    userId: string,
    id: string,
    paymentId: string,
    dto: UpdatePropertyPaymentDto,
    file?: Express.Multer.File,
  ) {
    const payment = await this.findOwnedPayment(userId, id, paymentId);

    if (dto.caption !== undefined) {
      payment.caption = dto.caption?.slice(0, 150);
    }

    if (payment.method === PaymentMethodEnum.REKENING) {
      if (dto.accountNumber !== undefined) {
        payment.accountNumber = dto.accountNumber?.trim();
      }
      if (dto.bankName !== undefined) {
        payment.bankName = dto.bankName?.trim();
      }
    }

    if (payment.method === PaymentMethodEnum.QRIS && file) {
      this.fileUploadService.deleteFile(payment.filePath);
      payment.filePath = this.fileUploadService.saveFile(file, PHOTO_FOLDER);
    }

    await this.paymentRepo.save(payment);
    return this.getMine(userId, id);
  }

  async deletePayment(userId: string, id: string, paymentId: string) {
    const payment = await this.findOwnedPayment(userId, id, paymentId);
    this.fileUploadService.deleteFile(payment.filePath);
    await this.paymentRepo.remove(payment);
    return this.getMine(userId, id);
  }
}
