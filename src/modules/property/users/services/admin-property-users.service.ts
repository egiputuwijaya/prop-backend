import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not } from 'typeorm';
import type { Response } from 'express';
import * as ExcelJS from 'exceljs';

import { PropertyUser } from '../../auth/entities/property-user.entity';
import { BlockUserDto } from '../dto/block-user.dto';
import { DeleteUserDto } from '../dto/delete-user.dto';
import { MailService } from 'src/common/services/mail.service';
import { PdfService } from 'src/common/services/pdf.service';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

@Injectable()
export class AdminPropertyUsersService {
  constructor(
    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,
    private readonly mailService: MailService,
    private readonly pdfService: PdfService,
  ) {}

  // =========================
  // MENGAMBIL SEMUA USER
  // =========================
  async getAllUsers(
    page: number = 1,
    limit: number = 10,
    status?: string,
    search?: string,
  ) {
    const qb = this.userRepo.createQueryBuilder('user');

    qb.where(
      `( :owner = ANY(user.roles) OR :public = ANY(user.roles) )
     AND NOT (:admin = ANY(user.roles))`,
      {
        owner: PropertyRoleEnum.PROPERTY_OWNER,
        public: PropertyRoleEnum.PUBLIC,
        admin: PropertyRoleEnum.ADMIN,
      },
    );

    if (status === 'blocked') {
      qb.andWhere('user.isBlocked = true');
    } else if (status === 'active') {
      qb.andWhere('user.isBlocked = false');
    }

    if (search?.trim()) {
      qb.andWhere(
        `
        (
          LOWER(user.name) LIKE LOWER(:search)
          OR LOWER(user.email) LIKE LOWER(:search)
        )
        `,
        { search: `%${search}%` },
      );
    }

    qb.andWhere('user.deletedAt IS NULL')
      .orderBy('"user"."created_at"', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    const users = data.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      roles: u.roles,
      isBlocked: u.isBlocked,
      profilePhoto: u.profilePhoto,
      createdAt: u.created_at,
    }));

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================
  // SUSPEND / BLOKIR AKUN
  // =========================
  async blockUser(id: string, dto: BlockUserDto, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User tidak ditemukan');

    user.isBlocked = true;
    user.blockedAt = new Date();
    user.blockedReason = dto.reason;
    await this.userRepo.save(user);

    console.log(`User ${user.id} disuspend oleh admin ${adminId}`);

    try {
      await this.mailService.sendPropertyUserBlocked(
        user.email,
        user.name,
        dto.reason,
      );
    } catch (e) {
      console.error('Email suspend gagal:', e);
    }

    return { message: 'Akun berhasil disuspend' };
  }

  // =========================
  // BUKA SUSPEND / BLOKIR AKUN
  // =========================
  async unblockUser(id: string, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User tidak ditemukan');

    user.isBlocked = false;
    user.blockedAt = null;
    user.blockedReason = null;
    await this.userRepo.save(user);

    console.log(`User ${user.id} dibuka suspend oleh admin ${adminId}`);

    try {
      await this.mailService.sendPropertyUserUnblocked(user.email, user.name);
    } catch (e) {
      console.error('Email buka suspend gagal:', e);
    }

    return { message: 'Suspend akun berhasil dibuka' };
  }

  // =========================
  // HAPUS AKUN (SOFT DELETE)
  // =========================
  async deleteUser(id: string, dto: DeleteUserDto, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User tidak ditemukan');

    // cegah double delete
    if (user.deletedAt) {
      throw new BadRequestException('Akun sudah dihapus');
    }

    console.log(
      `[USER DELETE] userId=${user.id} adminId=${adminId} reason=${dto.reason}`,
    );

    // kirim email dulu sebelum di-soft-delete
    try {
      await this.mailService.sendPropertyUserDeleted(
        user.email,
        user.name,
        dto.reason,
      );
    } catch (e) {
      console.error(`[EMAIL ERROR][DELETE USER] userId=${user.id}`, e);
    }

    // SOFT DELETE — akan dihapus permanen oleh cron setelah 30 hari
    user.deletedAt = new Date();
    user.deletedReason = dto.reason;
    await this.userRepo.save(user);

    return { message: 'Akun berhasil dihapus (dapat direstore dalam 30 hari)' };
  }

  // =========================
  // RESTORE AKUN (< 30 HARI)
  // =========================
  async restoreUser(id: string, adminId: string) {
    const user = await this.userRepo.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!user) throw new NotFoundException('User tidak ditemukan');

    if (!user.deletedAt) {
      throw new BadRequestException('Akun tidak dalam status terhapus');
    }

    // cek 30 hari
    const deletedDate = new Date(user.deletedAt);
    const now = new Date();
    const diffDays =
      (now.getTime() - deletedDate.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays > 30) {
      throw new BadRequestException(
        'Akun sudah melewati batas 30 hari dan tidak bisa direstore',
      );
    }

    await this.userRepo.restore(id);
    user.deletedAt = null;
    user.deletedReason = null;
    await this.userRepo.save(user);

    console.log(`User ${user.id} direstore oleh admin ${adminId}`);

    try {
      await this.mailService.sendPropertyUserRestored(user.email, user.name);
    } catch (e) {
      console.error('Email restore gagal:', e);
    }

    return { message: 'Akun berhasil direstore' };
  }

  // =========================
  // TAMPILKAN AKUN YANG TELAH DIHAPUS
  // =========================
  async getDeletedUsers(page = 1, limit = 10) {
    const [users, total] = await this.userRepo.findAndCount({
      withDeleted: true,
      where: {
        deletedAt: Not(IsNull()),
      },
      order: {
        deletedAt: 'DESC',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    const data = users.map((u) => {
      const deletedDate = u.deletedAt ? new Date(u.deletedAt) : null;
      let remainingDays = 0;
      let permanentDeleteAt: Date | null = null;

      if (deletedDate) {
        const diffDays = Math.floor(
          (Date.now() - deletedDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        remainingDays = Math.max(30 - diffDays, 0);
        permanentDeleteAt = new Date(deletedDate);
        permanentDeleteAt.setDate(permanentDeleteAt.getDate() + 30);
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        roles: u.roles,
        deletedAt: u.deletedAt,
        deletedReason: u.deletedReason,
        remainingDays,
        permanentDeleteAt,
      };
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================
  // QUERY USER AKTIF (untuk export) — non-admin, belum dihapus
  // =========================
  private buildExportQuery(status?: string, search?: string) {
    const qb = this.userRepo.createQueryBuilder('user');

    qb.where('user.deletedAt IS NULL').andWhere(
      `( :owner = ANY(user.roles) OR :public = ANY(user.roles) )
       AND NOT (:admin = ANY(user.roles))`,
      {
        owner: PropertyRoleEnum.PROPERTY_OWNER,
        public: PropertyRoleEnum.PUBLIC,
        admin: PropertyRoleEnum.ADMIN,
      },
    );

    if (status === 'blocked') {
      qb.andWhere('user.isBlocked = true');
    } else if (status === 'active') {
      qb.andWhere('user.isBlocked = false');
    }

    if (search?.trim()) {
      qb.andWhere(
        `(LOWER(user.name) LIKE LOWER(:search) OR LOWER(user.email) LIKE LOWER(:search))`,
        { search: `%${search}%` },
      );
    }

    qb.orderBy('"user"."created_at"', 'DESC');
    return qb;
  }

  // =========================
  // EXPORT EXCEL — SELURUH PENGGUNA
  // =========================
  async exportUsersExcel(status?: string, search?: string) {
    const data = await this.buildExportQuery(status, search).getMany();

    const fmt = (v?: Date | null) =>
      v ? new Date(v).toLocaleDateString('id-ID') : '-';

    const now = new Date();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Data Pengguna');

    sheet.columns = [
      { header: 'ID Pengguna', key: 'id', width: 38 },
      { header: 'Nama', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'No HP', key: 'phone', width: 18 },
      { header: 'Role', key: 'roles', width: 22 },
      { header: 'Status Akun', key: 'status', width: 14 },
      { header: 'Tanggal Suspend', key: 'blockedAt', width: 18 },
      { header: 'Alasan Suspend', key: 'blockedReason', width: 35 },
      { header: 'Tanggal Dibuat', key: 'createdAt', width: 18 },
      { header: 'Tanggal Export', key: 'exportDate', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    data.forEach((u) => {
      sheet.addRow({
        id: u.userCode || u.id,
        name: u.name ?? '-',
        email: u.email ?? '-',
        phone: u.phone ?? '-',
        roles: u.roles?.join(', ') ?? '-',
        status: u.isBlocked ? 'DISUSPEND' : 'AKTIF',
        blockedAt: fmt(u.blockedAt),
        blockedReason: u.blockedReason ?? '-',
        createdAt: fmt(u.created_at),
        exportDate: now.toLocaleDateString('id-ID'),
      });
    });

    return workbook;
  }

  // =========================
  // EXPORT PDF — SELURUH PENGGUNA
  // =========================
  async exportUsersPdf(status?: string, search?: string) {
    const users = await this.buildExportQuery(status, search).getMany();

    const data = users.map((u) => ({
      id: u.userCode || u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      roles: u.roles,
      isBlocked: u.isBlocked,
      blockedAt: u.blockedAt,
      blockedReason: u.blockedReason,
      createdAt: u.created_at,
    }));

    return this.pdfService.generatePropertyUsersReport(data, { status, search });
  }

  // =========================
  // EXPORT PDF — DETAIL SATU PENGGUNA
  // =========================
  async exportUserPdf(id: string, res: Response) {
    const user = await this.userRepo.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!user) throw new NotFoundException('User tidak ditemukan');

    const pdfBuffer = await this.pdfService.generatePropertyUserDetailReport({
      id: user.userCode || user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      roles: user.roles ?? [],
      isVerified: user.isVerified,
      isBlocked: user.isBlocked,
      blockedAt: user.blockedAt,
      blockedReason: user.blockedReason,
      deletedAt: user.deletedAt,
      deletedReason: user.deletedReason,
      createdAt: user.created_at,
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="pengguna-${user.id}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.end(pdfBuffer);
  }
}
