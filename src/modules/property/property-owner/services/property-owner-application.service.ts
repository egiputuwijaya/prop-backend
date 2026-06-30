import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PropertyOwner } from '../entities/property-owner.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';

import { ApplyPropertyOwnerDto } from '../dto/application/apply-property-owner.dto';

import { PropertyOwnerVerificationStatus } from 'src/common/enums/property/property-owner-verification-status.enum';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { FileUploadService } from 'src/common/services/file-upload.service';

@Injectable()
export class PropertyOwnerApplicationService {
  constructor(
    @InjectRepository(PropertyOwner, 'property')
    private readonly propertyOwnerRepo: Repository<PropertyOwner>,

    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,

    private readonly fileUploadService: FileUploadService,
  ) {}

  // =========================================================
  // PUBLIC → APPLY PROPERTY OWNER
  // =========================================================
  async apply(
    userId: string,
    dto: ApplyPropertyOwnerDto,
    file?: Express.Multer.File,
  ) {
    const user = await this.userRepo.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    // ---------------------------------------------------------
    // SUDAH PROPERTY OWNER
    // ---------------------------------------------------------
    if (user.roles?.includes(PropertyRoleEnum.PROPERTY_OWNER)) {
      throw new BadRequestException('User sudah menjadi property owner');
    }

    // ---------------------------------------------------------
    // VALIDASI NIK (KTP) — 16 digit
    // ---------------------------------------------------------
    if (!/^\d{16}$/.test(dto.identityNumber)) {
      throw new BadRequestException('Nomor KTP harus terdiri dari 16 digit angka');
    }

    // ---------------------------------------------------------
    // CARI PENGAJUAN EXISTING
    // ---------------------------------------------------------
    const existing = await this.propertyOwnerRepo.findOne({
      where: { userId },
      order: { created_at: 'DESC' },
    });

    // Masih pending → tidak boleh ajukan ulang
    if (
      existing &&
      existing.verificationStatus === PropertyOwnerVerificationStatus.PENDING
    ) {
      throw new BadRequestException('Pengajuan Anda masih diproses admin');
    }

    // ---------------------------------------------------------
    // VALIDASI FILE KTP
    // ---------------------------------------------------------
    // Wajib saat pengajuan baru; saat ajukan ulang boleh memakai KTP lama.
    if (!file && !existing?.identityPhoto) {
      throw new BadRequestException('Foto KTP wajib diupload');
    }

    // ---------------------------------------------------------
    // CEK DUPLIKAT NIK MILIK USER LAIN
    // ---------------------------------------------------------
    const duplicate = await this.propertyOwnerRepo.findOne({
      where: { identityNumber: dto.identityNumber },
    });

    if (duplicate && duplicate.userId !== userId) {
      throw new BadRequestException('Nomor KTP sudah digunakan');
    }

    // ---------------------------------------------------------
    // SIMPAN FILE KTP (jika ada upload baru)
    // ---------------------------------------------------------
    const identityPhoto = file
      ? this.fileUploadService.saveFile(file, 'property-owner/ktp')
      : existing?.identityPhoto;

    // ---------------------------------------------------------
    // UPDATE PENGAJUAN LAMA (mis. setelah ditolak)
    // ---------------------------------------------------------
    if (existing) {
      // Nama & telepon selalu mengikuti data akun user (tidak dari form)
      existing.fullName = user.name;
      existing.phone = user.phone ?? '';
      existing.identityNumber = dto.identityNumber;
      existing.address = dto.address;
      existing.experience = dto.experience ?? existing.experience;

      if (identityPhoto) {
        existing.identityPhoto = identityPhoto;
      }

      existing.verificationStatus = PropertyOwnerVerificationStatus.PENDING;
      existing.rejectionReason = null as unknown as string;
      existing.verifiedAt = null as unknown as Date;
      existing.verifiedBy = null as unknown as string;

      await this.propertyOwnerRepo.save(existing);

      return {
        message: 'Pengajuan berhasil dikirim ulang, menunggu verifikasi admin',
      };
    }

    // ---------------------------------------------------------
    // BUAT PENGAJUAN BARU
    // ---------------------------------------------------------
    const application = this.propertyOwnerRepo.create({
      userId,
      fullName: user.name,
      phone: user.phone ?? '',
      identityNumber: dto.identityNumber,
      identityPhoto: identityPhoto as string,
      address: dto.address,
      experience: dto.experience ?? (null as unknown as string),
      verificationStatus: PropertyOwnerVerificationStatus.PENDING,
    });

    await this.propertyOwnerRepo.save(application);

    return {
      message: 'Pengajuan berhasil dikirim, menunggu verifikasi admin',
    };
  }

  // =========================================================
  // PUBLIC → GET MY APPLICATION
  // =========================================================
  async getMyApplication(userId: string) {
    const application = await this.propertyOwnerRepo.findOne({
      where: { userId },
      order: { created_at: 'DESC' },
    });

    return application ?? null;
  }
}
