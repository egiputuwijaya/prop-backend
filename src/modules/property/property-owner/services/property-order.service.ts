import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { PropertyOrder } from '../../property/entities/property-order.entity';
import { Property } from '../../property/entities/property.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';

import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { PropertyOrderStatus } from 'src/common/enums/property/property-order-status.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';

import { MailService } from 'src/common/services/mail.service';
import {
  CreatePropertyOrderDto,
  ProcessPropertyOrderDto,
} from '../dto/owner/create-property-order.dto';

const RESERVED_STATUSES = [
  PropertyOrderStatus.PENDING,
  PropertyOrderStatus.CONFIRMED,
];

@Injectable()
export class PropertyOrderService {
  constructor(
    @InjectRepository(PropertyOrder, 'property')
    private readonly orderRepo: Repository<PropertyOrder>,

    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,

    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,

    private readonly mailService: MailService,
  ) {}

  async getAvailableUnits(propertyId: string, totalUnits: number) {
    const r = await this.orderRepo.query(
      `SELECT COALESCE(SUM(units), 0) AS reserved
       FROM property_orders
       WHERE property_id = $1 AND status = ANY($2)`,
      [propertyId, RESERVED_STATUSES],
    );
    const reserved = Number(r[0]?.reserved ?? 0);
    return Math.max(0, (totalUnits ?? 0) - reserved);
  }

  // =========================================================
  // CEK KETERSEDIAAN UNIT BERDASARKAN TANGGAL/JAM YANG DIPILIH
  // Hanya pesanan yang SUDAH DISETUJUI (CONFIRMED) & bentrok slot
  // yang mengurangi ketersediaan.
  // =========================================================
  async checkSlotAvailability(
    propertyId: string,
    input: {
      rentalCategory: RentalCategoryEnum;
      startDate?: string;
      endDate?: string;
      startTime?: string;
      endTime?: string;
    },
  ) {
    const property = await this.propertyRepo.findOne({
      where: { id: propertyId },
    });
    if (!property || property.status !== PropertyStatusEnum.APPROVED) {
      throw new NotFoundException('Property tidak ditemukan');
    }

    const totalUnits = property.totalUnits ?? 0;

    const confirmed = await this.orderRepo.find({
      where: { propertyId, status: PropertyOrderStatus.CONFIRMED },
    });

    const target = {
      id: '__preview__',
      rentalCategory: input.rentalCategory,
      units: 0,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? input.startDate ?? null,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
    } as unknown as PropertyOrder;

    const reservedUnits = this.overlapConfirmedUnits(target, confirmed);
    const availableUnits = Math.max(0, totalUnits - reservedUnits);

    return {
      totalUnits,
      reservedUnits,
      availableUnits,
      hasOverlap: reservedUnits > 0,
      isFull: availableUnits <= 0,
    };
  }

  // =========================================================
  // CUSTOMER → BUAT PESANAN
  // =========================================================
  async createOrder(
    userId: string,
    propertyId: string,
    dto: CreatePropertyOrderDto,
  ) {
    const property = await this.propertyRepo.findOne({
      where: { id: propertyId },
    });
    if (!property || property.status !== PropertyStatusEnum.APPROVED) {
      throw new NotFoundException('Property tidak ditemukan');
    }

    if (property.ownerId === userId) {
      throw new BadRequestException('Anda tidak dapat membuat pesanan untuk property Anda sendiri');
    }

    // Tolak pemesanan jika owner sedang disuspend admin.
    if (property.ownerId) {
      const owner = await this.userRepo.findOne({
        where: { id: property.ownerId },
      });
      if (owner?.ownerSuspendedAt) {
        throw new BadRequestException(
          'Property owner sedang disuspend. Pemesanan tidak tersedia untuk saat ini.',
        );
      }
    }

    const prices = property.rentalPrices ?? {};
    const unitPrice = Number(prices[dto.rentalCategory]);
    if (!unitPrice || unitPrice <= 0) {
      throw new BadRequestException(
        'Kategori sewa tidak tersedia untuk property ini',
      );
    }

    const units = Math.floor(dto.units);
    if (units < 1) throw new BadRequestException('Jumlah unit minimal 1');

    // Ketersediaan dihitung berdasarkan slot tanggal/jam yang dipilih:
    // hanya pesanan CONFIRMED yang bentrok yang mengurangi unit.
    const totalUnits = property.totalUnits ?? 0;
    const confirmed = await this.orderRepo.find({
      where: { propertyId, status: PropertyOrderStatus.CONFIRMED },
    });
    const slotTarget = {
      id: '__new__',
      rentalCategory: dto.rentalCategory,
      units,
      startDate: dto.startDate ?? null,
      endDate: dto.endDate ?? dto.startDate ?? null,
      startTime: dto.startTime ?? null,
      endTime: dto.endTime ?? null,
    } as unknown as PropertyOrder;
    const reserved = this.overlapConfirmedUnits(slotTarget, confirmed);
    if (reserved + units > totalUnits) {
      const available = Math.max(0, totalUnits - reserved);
      throw new BadRequestException(
        available > 0
          ? `Hanya tersisa ${available} unit pada tanggal/jam tersebut`
          : 'Sudah penuh pada tanggal/jam tersebut',
      );
    }

    const duration = Math.max(1, Math.floor(dto.duration));
    const totalPrice = unitPrice * duration * units;

    const customer = await this.userRepo.findOne({ where: { id: userId } });

    const name = (dto.customerName ?? customer?.name ?? '').trim();
    const phone = (dto.customerPhone ?? customer?.phone ?? '').trim();
    const email = (dto.customerEmail ?? customer?.email ?? '').trim();

    if (!name) throw new BadRequestException('Nama wajib diisi');
    if (!phone) throw new BadRequestException('Nomor telepon wajib diisi');
    if (!email) throw new BadRequestException('Email wajib diisi');

    const order = this.orderRepo.create({
      property: { id: propertyId } as Property,
      propertyId,
      ownerId: property.ownerId,
      customer: { id: userId } as PropertyUser,
      customerId: userId,
      customerName: name,
      customerPhone: phone,
      customerEmail: email,
      rentalCategory: dto.rentalCategory,
      units,
      duration,
      startDate: dto.startDate,
      endDate: dto.endDate,
      startTime: dto.startTime,
      endTime: dto.endTime,
      unitPrice,
      totalPrice,
      note: dto.note,
      status: PropertyOrderStatus.PENDING,
    });

    const saved = await this.orderRepo.save(order);

    // Email ke owner
    if (property.ownerId) {
      const owner = await this.userRepo.findOne({
        where: { id: property.ownerId },
      });
      if (owner?.email) {
        await this.mailService.sendPropertyOrderToOwner(
          owner.email,
          owner.name,
          {
            propertyTitle: property.title ?? property.displayName ?? '-',
            customerName: name,
            customerPhone: phone,
            customerEmail: email,
            rentalCategory: dto.rentalCategory,
            units,
            duration,
            totalPrice,
            startDate: dto.startDate,
            endDate: dto.endDate,
          },
        );
      }
    }

    return saved;
  }

  // =========================================================
  // CUSTOMER → DAFTAR PESANAN SAYA
  // =========================================================
  async listMyOrders(userId: string, status?: PropertyOrderStatus) {
    const orders = await this.orderRepo.find({
      where: status ? { customerId: userId, status } : { customerId: userId },
      relations: { property: { propertyPayments: true } },
      order: { created_at: 'DESC' },
    });

    return orders.map((o) => {
      const payments = [...(o.property?.propertyPayments ?? [])]
        .sort((a, b) => a.order - b.order)
        .map((p) => ({
          id: p.id,
          method: p.method,
          filePath: p.filePath ?? null,
          caption: p.caption ?? null,
          accountNumber: p.accountNumber ?? null,
          bankName: p.bankName ?? null,
        }));
      return { ...this.mapOrder(o, false), payments };
    });
  }

  // =========================================================
  // KONFLIK SLOT (tanggal/jam) — hitung unit terkonfirmasi yang bentrok
  // =========================================================
  private rangesOverlap(
    aStart: string,
    aEnd: string,
    bStart: string,
    bEnd: string,
  ) {
    return aStart <= bEnd && bStart <= aEnd;
  }

  private timesOverlap(aS: string, aE: string, bS: string, bE: string) {
    return aS < bE && bS < aE;
  }

  private overlapConfirmedUnits(
    target: PropertyOrder,
    confirmed: PropertyOrder[],
  ): number {
    let total = 0;
    for (const c of confirmed) {
      if (c.id === target.id) continue;

      const tStart = target.startDate;
      const tEnd = target.endDate ?? target.startDate;
      const cStart = c.startDate;
      const cEnd = c.endDate ?? c.startDate;

      // Tanggal tidak lengkap → anggap bentrok (konservatif).
      if (!tStart || !tEnd || !cStart || !cEnd) {
        total += c.units;
        continue;
      }

      if (!this.rangesOverlap(tStart, tEnd, cStart, cEnd)) continue;

      // Khusus jam vs jam pada hari yang sama → cek tumpang tindih jam.
      const bothHourlySameDay =
        target.rentalCategory === RentalCategoryEnum.HOURLY &&
        c.rentalCategory === RentalCategoryEnum.HOURLY &&
        target.startDate === target.endDate &&
        c.startDate === c.endDate;

      if (
        bothHourlySameDay &&
        target.startTime &&
        target.endTime &&
        c.startTime &&
        c.endTime
      ) {
        if (
          !this.timesOverlap(
            target.startTime,
            target.endTime,
            c.startTime,
            c.endTime,
          )
        ) {
          continue;
        }
      }

      total += c.units;
    }
    return total;
  }

  private mapOrder(o: PropertyOrder, canApprove: boolean) {
    return {
      id: o.id,
      status: o.status,
      property: o.property
        ? {
            id: o.property.id,
            title: o.property.title ?? o.property.displayName ?? o.property.code,
          }
        : null,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      customerEmail: o.customerEmail,
      rentalCategory: o.rentalCategory,
      units: o.units,
      duration: o.duration,
      startDate: o.startDate ?? null,
      endDate: o.endDate ?? null,
      startTime: o.startTime ?? null,
      endTime: o.endTime ?? null,
      unitPrice: Number(o.unitPrice),
      totalPrice: Number(o.totalPrice),
      note: o.note ?? null,
      created_at: o.created_at,
      canApprove,
    };
  }

  // =========================================================
  // OWNER → DAFTAR PESANAN
  // =========================================================
  async listOwnerOrders(ownerId: string, status?: PropertyOrderStatus) {
    const orders = await this.orderRepo.find({
      where: status ? { ownerId, status } : { ownerId },
      relations: { property: true },
      order: { created_at: 'DESC' },
    });

    const propIds = [...new Set(orders.map((o) => o.propertyId))];
    const confirmed = propIds.length
      ? await this.orderRepo.find({
          where: {
            propertyId: In(propIds),
            status: PropertyOrderStatus.CONFIRMED,
          },
        })
      : [];

    return orders.map((o) => {
      const totalUnits = o.property?.totalUnits ?? 0;
      const sameProp = confirmed.filter((c) => c.propertyId === o.propertyId);
      const canApprove =
        o.status === PropertyOrderStatus.PENDING &&
        this.overlapConfirmedUnits(o, sameProp) + o.units <= totalUnits;
      return this.mapOrder(o, canApprove);
    });
  }

  // =========================================================
  // OWNER → DETAIL PESANAN (+ opsi pembayaran + canApprove)
  // =========================================================
  async getOwnerOrderDetail(ownerId: string, orderId: string) {
    const o = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: { property: { propertyPayments: true } },
    });
    if (!o) throw new NotFoundException('Pesanan tidak ditemukan');
    if (o.ownerId !== ownerId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }

    const totalUnits = o.property?.totalUnits ?? 0;
    const confirmed = await this.orderRepo.find({
      where: {
        propertyId: o.propertyId,
        status: PropertyOrderStatus.CONFIRMED,
      },
    });
    const canApprove =
      o.status === PropertyOrderStatus.PENDING &&
      this.overlapConfirmedUnits(o, confirmed) + o.units <= totalUnits;

    const payments = [...(o.property?.propertyPayments ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((p) => ({
        id: p.id,
        method: p.method,
        filePath: p.filePath ?? null,
        caption: p.caption ?? null,
        accountNumber: p.accountNumber ?? null,
        bankName: p.bankName ?? null,
      }));

    return { ...this.mapOrder(o, canApprove), payments };
  }

  // =========================================================
  // OWNER → SETUJUI PESANAN (+ email + opsi pembayaran)
  // =========================================================
  async approveOrder(
    ownerId: string,
    orderId: string,
    dto: ProcessPropertyOrderDto,
  ) {
    const o = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: { property: { propertyPayments: true } },
    });
    if (!o) throw new NotFoundException('Pesanan tidak ditemukan');
    if (o.ownerId !== ownerId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }
    if (o.status !== PropertyOrderStatus.PENDING) {
      throw new BadRequestException('Pesanan tidak dalam status menunggu');
    }

    const totalUnits = o.property?.totalUnits ?? 0;
    const confirmed = await this.orderRepo.find({
      where: {
        propertyId: o.propertyId,
        status: PropertyOrderStatus.CONFIRMED,
      },
    });
    if (this.overlapConfirmedUnits(o, confirmed) + o.units > totalUnits) {
      throw new BadRequestException(
        'Tidak ada unit kosong pada tanggal/jam tersebut. Pesanan tidak dapat disetujui, hanya bisa ditolak.',
      );
    }

    o.status = PropertyOrderStatus.CONFIRMED;
    await this.orderRepo.save(o);

    // Bangun opsi pembayaran untuk email
    const appUrl =
      process.env.APP_URL || `http://localhost:${process.env.PORT || 3001}`;
    const paymentOptions = (o.property?.propertyPayments ?? []).map((p) => {
      const filename = p.filePath ? p.filePath.split('/').pop() : null;
      return {
        method: p.method as string,
        caption: p.caption ?? null,
        accountNumber: p.accountNumber ?? null,
        bankName: p.bankName ?? null,
        qrisUrl: filename
          ? `${appUrl}/property/property-owner/file/application/${filename}`
          : null,
      };
    });

    if (o.customerEmail) {
      await this.mailService.sendPropertyOrderApprovedToCustomer(
        o.customerEmail,
        o.customerName,
        {
          propertyTitle:
            o.property?.title ?? o.property?.displayName ?? '-',
          rentalCategory: o.rentalCategory,
          units: o.units,
          duration: o.duration,
          totalPrice: Number(o.totalPrice),
          startDate: o.startDate ?? null,
          endDate: o.endDate ?? null,
          startTime: o.startTime ?? null,
          endTime: o.endTime ?? null,
        },
        paymentOptions,
        dto.message?.trim() || null,
      );
    }

    return { message: 'Pesanan disetujui & pemberitahuan dikirim ke pemesan' };
  }

  // =========================================================
  // OWNER → TOLAK PESANAN (+ email)
  // =========================================================
  async rejectOrder(
    ownerId: string,
    orderId: string,
    dto: ProcessPropertyOrderDto,
  ) {
    const o = await this.orderRepo.findOne({
      where: { id: orderId },
      relations: { property: true },
    });
    if (!o) throw new NotFoundException('Pesanan tidak ditemukan');
    if (o.ownerId !== ownerId) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }
    if (o.status !== PropertyOrderStatus.PENDING) {
      throw new BadRequestException('Pesanan tidak dalam status menunggu');
    }

    o.status = PropertyOrderStatus.REJECTED;
    await this.orderRepo.save(o);

    if (o.customerEmail) {
      await this.mailService.sendPropertyOrderRejectedToCustomer(
        o.customerEmail,
        o.customerName,
        o.property?.title ?? o.property?.displayName ?? '-',
        dto.message?.trim() || null,
      );
    }

    return { message: 'Pesanan ditolak & pemberitahuan dikirim ke pemesan' };
  }
}
