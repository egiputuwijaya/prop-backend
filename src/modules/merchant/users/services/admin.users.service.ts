import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, Not } from 'typeorm';
import * as ExcelJS from 'exceljs';

import { User } from '../../auth/entities/user.entity';
import { BlockUserDto } from '../dto/block-user.dto';
import { DeleteUserDto } from '../dto/delete-user.dto';
import { MailService } from 'src/common/services/mail.service';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { PdfService } from 'src/common/services/pdf.service';
import { Response } from 'express';

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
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
      `( :merchant = ANY(user.roles) OR :public = ANY(user.roles) )
     AND NOT (:admin = ANY(user.roles))`,
      {
        merchant: RoleEnum.MERCHANT,
        public: RoleEnum.PUBLIC,
        admin: RoleEnum.ADMIN,
      },
    );

    if (status === 'blocked') {
      qb.andWhere('user.isBlocked = true');
    } else if (status === 'active') {
      qb.andWhere('user.isBlocked = false');
    }

    if (search) {
      qb.andWhere(
        `
    (
      LOWER(user.name) LIKE LOWER(:search)
      OR LOWER(user.email) LIKE LOWER(:search)
      OR LOWER(user.userCode) LIKE LOWER(:search)
    )
    `,
        {
          search: `%${search}%`,
        },
      );
    }

    qb.andWhere('user.deletedAt IS NULL')
      .orderBy('"user"."created_at"', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .select([
        'user.id',
        'user.userCode',
        'user.email',
        'user.name',
        'user.roles',
        'user.isBlocked',
        'user.profilePhoto',
        '"user"."created_at"',
      ]);

    const raw = await qb.getRawMany();

    const total = await qb.clone().skip(undefined).take(undefined).getCount();

    const users = raw.map((u) => ({
      id: u.user_id,
      userCode: u.user_userCode,
      name: u.user_name,
      email: u.user_email,
      roles: u.user_roles,
      isBlocked: u.user_isBlocked,
      profilePhoto: u.user_profilePhoto,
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
  // BLOKIR USER
  // =========================
  async blockUser(id: string, dto: BlockUserDto, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User not found');
    user.isBlocked = true;
    user.blockedAt = new Date();
    user.blockedReason = dto.reason;
    await this.userRepo.save(user);

    console.log(`User ${user.id} diblokir oleh admin ${adminId}`);

    try {
      await this.mailService.sendUserBlocked(user.email, user.name, dto.reason);
    } catch (e) {
      console.error('Email block gagal:', e);
    }

    return { message: 'User blocked successfully' };
  }

  // =========================
  // BUKA BLOKIR USER
  // =========================
  async unblockUser(id: string, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User not found');

    user.isBlocked = false;
    user.blockedAt = null;
    user.blockedReason = null;

    await this.userRepo.save(user);

    console.log(`User ${user.id} di-unblock oleh admin ${adminId}`);
    try {
      await this.mailService.sendUserUnblocked(user.email, user.name);
    } catch (e) {
      console.error('Email unblock gagal:', e);
    }

    return { message: 'User unblocked successfully' };
  }

  // =========================
  // HAPUS PERMANEN USER
  // =========================
  async deleteUser(id: string, dto: DeleteUserDto, adminId: string) {
    const user = await this.userRepo.findOne({ where: { id } });

    if (!user) throw new NotFoundException('User not found');

    // cegah double delete
    if (user.deletedAt) {
      throw new BadRequestException('User already deleted');
    }

    console.log(
      `[USER DELETE] userId=${user.id} adminId=${adminId} reason=${dto.reason}`,
    );

    // kirim email dulu
    try {
      await this.mailService.sendUserDeleted(user.email, user.name, dto.reason);
    } catch (e) {
      console.error(`[EMAIL ERROR][DELETE USER] userId=${user.id}`, e);
    }

    // SOFT DELETE
    user.deletedAt = new Date();
    user.deletedReason = dto.reason;

    await this.userRepo.save(user);

    return { message: 'User deleted (soft delete) successfully' };
  }

  // =========================
  // RESTRORE USER KETIKA SUDAH DI HAPUS KURANG DARI 30 HARI
  // =========================
  async restoreUser(id: string, adminId: string) {
    const user = await this.userRepo.findOne({
      where: { id },
      withDeleted: true,
    });

    if (!user) throw new NotFoundException('User not found');

    if (!user.deletedAt) {
      throw new BadRequestException('User tidak dalam status terhapus');
    }

    // cek 30 hari
    const deletedDate = new Date(user.deletedAt);
    const now = new Date();

    const diffDays =
      (now.getTime() - deletedDate.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays > 30) {
      throw new BadRequestException(
        'User sudah melewati batas 30 hari dan tidak bisa direstore',
      );
    }

    // restore
    await this.userRepo.restore(id);
    await this.userRepo.update(id, { deletedReason: null });

    console.log(`User ${user.id} direstore oleh admin ${adminId}`);

    return { message: 'User berhasil direstore' };
  }

  // =========================
  // TAMPILKAN USER YANG TELAH DIDELETE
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
  // EXPORT EXCEL KELOLA PENGGUNA
  // =========================
  async exportUsersExcel(status?: string, search?: string) {
    const qb = this.userRepo.createQueryBuilder('user');

    qb.where('user.deletedAt IS NULL');

    qb.andWhere(
      `( :merchant = ANY(user.roles) OR :public = ANY(user.roles) )
     AND NOT (:admin = ANY(user.roles))`,
      {
        merchant: RoleEnum.MERCHANT,
        public: RoleEnum.PUBLIC,
        admin: RoleEnum.ADMIN,
      },
    );

    // =========================
    // FILTER STATUS
    // =========================

    if (status === 'blocked') {
      qb.andWhere('user.isBlocked = true');
    } else if (status === 'active') {
      qb.andWhere('user.isBlocked = false');
    }

    // =========================
    // SEARCH
    // =========================

    if (search?.trim()) {
      qb.andWhere(
        `
      (
        LOWER(user.name) LIKE :search
        OR LOWER(user.email) LIKE :search
      )
      `,
        {
          search: `%${search.toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('user.created_at', 'DESC');

    const data = await qb.getMany();

    // =========================
    // HELPER
    // =========================

    const formatDate = (value?: Date | null) => {
      if (!value) return '-';

      return new Date(value).toLocaleDateString('id-ID');
    };

    const now = new Date();

    const exportDate = now.toLocaleDateString('id-ID');

    const exportTime = now.toLocaleTimeString('id-ID');

    // =========================
    // EXCEL
    // =========================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet('Users Management');

    sheet.columns = [
      {
        header: 'ID User',
        key: 'userCode',
        width: 30,
      },
      {
        header: 'Nama',
        key: 'name',
        width: 25,
      },
      {
        header: 'Email',
        key: 'email',
        width: 35,
      },
      {
        header: 'No HP',
        key: 'phone',
        width: 20,
      },
      {
        header: 'Role',
        key: 'roles',
        width: 25,
      },
      {
        header: 'Status Akun',
        key: 'status',
        width: 18,
      },
      {
        header: 'Tanggal Block',
        key: 'blockedAt',
        width: 20,
      },
      {
        header: 'Alasan Block',
        key: 'blockedReason',
        width: 40,
      },
      {
        header: 'Tanggal Dibuat',
        key: 'createdAt',
        width: 20,
      },
      {
        header: 'Tanggal Export',
        key: 'exportDate',
        width: 18,
      },
      {
        header: 'Waktu Export',
        key: 'exportTime',
        width: 15,
      },
    ];

    sheet.getRow(1).font = {
      bold: true,
    };

    // =========================
    // DATA
    // =========================

    data.forEach((user) => {
      sheet.addRow({
        userCode: user.userCode ?? '-',

        name: user.name ?? '-',

        email: user.email ?? '-',

        phone: user.phone ?? '-',

        roles: user.roles?.join(', ') ?? '-',

        status: user.isBlocked ? 'BLOCKED' : 'ACTIVE',

        blockedAt: formatDate(user.blockedAt),

        blockedReason: user.blockedReason ?? '-',

        createdAt: formatDate(user.created_at),

        exportDate,

        exportTime,
      });
    });

    return workbook;
  }

  // =========================
  // EXPORT PDF KELOLA PENGGUNA SELURUH
  // =========================
  async exportUsersPdf(status?: string, search?: string) {
    const qb = this.userRepo.createQueryBuilder('user');

    // =====================================
    // HANYA USER AKTIF (TIDAK TERHAPUS)
    // =====================================

    qb.where('user.deletedAt IS NULL');

    // =====================================
    // HANYA PUBLIC & MERCHANT
    // =====================================

    qb.andWhere(
      `
      (
        :merchant = ANY(user.roles)
        OR
        :public = ANY(user.roles)
      )
      AND NOT (
        :admin = ANY(user.roles)
      )
    `,
      {
        merchant: RoleEnum.MERCHANT,
        public: RoleEnum.PUBLIC,
        admin: RoleEnum.ADMIN,
      },
    );

    // =====================================
    // FILTER STATUS
    // =====================================

    if (status === 'blocked') {
      qb.andWhere('user.isBlocked = true');
    } else if (status === 'active') {
      qb.andWhere('user.isBlocked = false');
    }

    // =====================================
    // SEARCH
    // =====================================

    if (search?.trim()) {
      qb.andWhere(
        `
        (
          LOWER(user.name) LIKE :search
          OR
          LOWER(user.email) LIKE :search
        )
      `,
        {
          search: `%${search.toLowerCase()}%`,
        },
      );
    }

    // =====================================
    // ORDER
    // =====================================

    qb.orderBy('user.created_at', 'DESC');

    const users = await qb.getMany();

    // =====================================
    // GENERATE PDF
    // =====================================

    return this.pdfService.generateUsersReport(users, {
      status,
      search,
    });
  }

  // =========================
  // EXPORT PDF DETAIL USER
  // =========================

  async exportUserPdf(id: string, res: Response) {
    const user = await this.userRepo.findOne({
      where: {
        id,
      },
      relations: {
        merchantProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    const pdfBuffer = await this.pdfService.generateUserDetailReport({
      id: user.id,

      userCode: user.userCode,

      name: user.name,

      email: user.email,

      phone: user.phone,

      roles: user.roles,

      isVerified: user.isVerified,

      isBlocked: user.isBlocked,

      blockedAt: user.blockedAt,

      blockedReason: user.blockedReason,

      deletedAt: user.deletedAt,

      deletedReason: user.deletedReason,

      createdAt: user.created_at,

      merchantProfile: user.merchantProfile
        ? {
            nik: user.merchantProfile.nik,

            nibNumber: user.merchantProfile.nibNumber,

            birthPlace: user.merchantProfile.birthPlace,

            birthDate: user.merchantProfile.birthDate,

            address: user.merchantProfile.address,

            verificationStatus: user.merchantProfile.verificationStatus,

            accessStatus: user.merchantProfile.accessStatus,

            approvedAt: user.merchantProfile.approvedAt,

            suspendedAt: user.merchantProfile.suspendedAt,

            suspendReason: user.merchantProfile.suspendReason,
          }
        : null,
    });

    const filename = `user-detail-${user.id}.pdf`;

    res.set({
      'Content-Type': 'application/pdf',

      'Content-Disposition': `attachment; filename="${filename}"`,

      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  // =========================
  // EXPORT EXCEL RIWAYAT DELETE
  // =========================
  // =========================
  // EXPORT EXCEL RIWAYAT DELETE
  // =========================
  async exportDeletedUsersExcel(search?: string) {
    const qb = this.userRepo.createQueryBuilder('user').withDeleted();

    qb.where('user.deletedAt IS NOT NULL');

    // =========================
    // SEARCH
    // =========================

    if (search?.trim()) {
      qb.andWhere(
        `
      (
        LOWER(user.name) LIKE :search
        OR LOWER(user.email) LIKE :search
      )
      `,
        {
          search: `%${search.toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('user.deletedAt', 'DESC');

    const data = await qb.getMany();

    // =========================
    // HELPER
    // =========================

    const formatDate = (value?: Date | null) => {
      if (!value) return '-';

      return new Date(value).toLocaleDateString('id-ID');
    };

    const now = new Date();

    const exportDate = now.toLocaleDateString('id-ID');

    const exportTime = now.toLocaleTimeString('id-ID');

    const getRemainingDays = (deletedAt?: Date | null) => {
      if (!deletedAt) return 0;

      const expiryDays = 30;

      const diffTime = now.getTime() - new Date(deletedAt).getTime();

      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      const remaining = expiryDays - diffDays;

      return remaining > 0 ? remaining : 0;
    };

    const getPermanentDeleteDate = (deletedAt?: Date | null) => {
      if (!deletedAt) return '-';

      const date = new Date(deletedAt);

      date.setDate(date.getDate() + 30);

      return date.toLocaleDateString('id-ID');
    };

    // =========================
    // EXCEL
    // =========================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet('Deleted Users');

    sheet.columns = [
      {
        header: 'ID User',
        key: 'id',
        width: 40,
      },
      {
        header: 'Nama',
        key: 'name',
        width: 25,
      },
      {
        header: 'Email',
        key: 'email',
        width: 35,
      },
      {
        header: 'No HP',
        key: 'phone',
        width: 20,
      },
      {
        header: 'Role',
        key: 'roles',
        width: 25,
      },
      {
        header: 'Status Akun',
        key: 'status',
        width: 18,
      },
      {
        header: 'Tanggal Block',
        key: 'blockedAt',
        width: 20,
      },
      {
        header: 'Alasan Block',
        key: 'blockedReason',
        width: 40,
      },
      {
        header: 'Tanggal Delete',
        key: 'deletedAt',
        width: 20,
      },
      {
        header: 'Sisa Waktu (Hari)',
        key: 'remainingDays',
        width: 20,
      },
      {
        header: 'Hapus Permanen Pada',
        key: 'permanentDeleteDate',
        width: 25,
      },
      {
        header: 'Alasan Delete',
        key: 'deletedReason',
        width: 40,
      },
      {
        header: 'Tanggal Dibuat',
        key: 'createdAt',
        width: 20,
      },
      {
        header: 'Tanggal Export',
        key: 'exportDate',
        width: 18,
      },
      {
        header: 'Waktu Export',
        key: 'exportTime',
        width: 15,
      },
    ];

    sheet.getRow(1).font = {
      bold: true,
    };

    // =========================
    // DATA
    // =========================

    data.forEach((user) => {
      sheet.addRow({
        id: user.id,

        name: user.name ?? '-',

        email: user.email ?? '-',

        phone: user.phone ?? '-',

        roles: user.roles?.join(', ') ?? '-',

        status: user.isBlocked ? 'BLOCKED' : 'ACTIVE',

        blockedAt: formatDate(user.blockedAt),

        blockedReason: user.blockedReason ?? '-',

        deletedAt: formatDate(user.deletedAt),

        remainingDays: `${getRemainingDays(user.deletedAt)} Hari`,

        permanentDeleteDate: getPermanentDeleteDate(user.deletedAt),

        deletedReason: user.deletedReason ?? '-',

        createdAt: formatDate(user.created_at),

        exportDate,

        exportTime,
      });
    });

    return workbook;
  }

  // =========================
  // EXPORT PDF RIWAYAT DELETE
  // =========================
  async exportDeletedUsersPdf(search?: string) {
    const qb = this.userRepo.createQueryBuilder('user').withDeleted();

    qb.where('user.deletedAt IS NOT NULL');

    // =========================
    // SEARCH
    // =========================

    if (search?.trim()) {
      qb.andWhere(
        `
      (
        LOWER(user.name) LIKE :search
        OR LOWER(user.email) LIKE :search
      )
      `,
        {
          search: `%${search.toLowerCase()}%`,
        },
      );
    }

    qb.orderBy('user.deletedAt', 'DESC');

    const users = await qb.getMany();

    // =========================
    // HELPER
    // =========================

    const now = new Date();

    const getRemainingDays = (deletedAt?: Date | null) => {
      if (!deletedAt) return 0;

      const expiryDays = 30;

      const diffTime = now.getTime() - new Date(deletedAt).getTime();

      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      const remaining = expiryDays - diffDays;

      return remaining > 0 ? remaining : 0;
    };

    const getPermanentDeleteDate = (deletedAt?: Date | null) => {
      if (!deletedAt) return null;

      const date = new Date(deletedAt);

      date.setDate(date.getDate() + 30);

      return date;
    };

    // =========================
    // REPORT DATA
    // =========================

    const reportData = users.map((user) => ({
      id: user.id,

      name: user.name ?? '-',

      email: user.email ?? '-',

      phone: user.phone ?? '-',

      roles: user.roles?.join(', ') ?? '-',

      status: user.isBlocked ? 'BLOCKED' : 'ACTIVE',

      blockedAt: user.blockedAt ?? null,

      blockedReason: user.blockedReason ?? '-',

      deletedAt: user.deletedAt ?? null,

      deletedReason: user.deletedReason ?? '-',

      createdAt: user.created_at ?? null,

      remainingDays: getRemainingDays(user.deletedAt),

      permanentDeleteDate: getPermanentDeleteDate(user.deletedAt),
    }));

    // =========================
    // GENERATE PDF
    // =========================

    return this.pdfService.generateDeletedUsersReport(reportData);
  }
}
