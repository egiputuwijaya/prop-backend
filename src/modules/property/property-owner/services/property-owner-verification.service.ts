import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull } from 'typeorm';

import { PropertyOwner } from '../entities/property-owner.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';

import { RejectPropertyOwnerDto } from '../dto/application/reject-property-owner.dto';

import { PropertyOwnerVerificationStatus } from 'src/common/enums/property/property-owner-verification-status.enum';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { MailService } from 'src/common/services/mail.service';
import { PdfService } from 'src/common/services/pdf.service';

import type { Response } from 'express';
import * as ExcelJS from 'exceljs';

@Injectable()
export class PropertyOwnerVerificationService {
  constructor(
    @InjectRepository(PropertyOwner, 'property')
    private readonly propertyOwnerRepo: Repository<PropertyOwner>,

    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,

    private readonly mailService: MailService,
    private readonly pdfService: PdfService,
  ) {}

  // =========================================================
  // ADMIN → LIST PENGAJUAN (default: pending)
  // =========================================================
  async getApplications(status?: PropertyOwnerVerificationStatus) {
    return this.propertyOwnerRepo.find({
      where: {
        verificationStatus: status ?? PropertyOwnerVerificationStatus.PENDING,
      },
      relations: { user: true },
      order: { created_at: 'DESC' },
    });
  }

  // =========================================================
  // ADMIN → RIWAYAT VERIFIKASI (APPROVED + REJECTED)
  // filter: status (APPROVED/REJECTED), pencarian, rentang tanggal verifikasi
  // =========================================================
  private buildHistoryQuery(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const qb = this.propertyOwnerRepo
      .createQueryBuilder('owner')
      .leftJoinAndSelect('owner.user', 'user')
      .where('owner.verificationStatus IN (:...sts)', {
        sts: [
          PropertyOwnerVerificationStatus.APPROVED,
          PropertyOwnerVerificationStatus.REJECTED,
        ],
      });

    if (
      status === PropertyOwnerVerificationStatus.APPROVED ||
      status === PropertyOwnerVerificationStatus.REJECTED
    ) {
      qb.andWhere('owner.verificationStatus = :one', { one: status });
    }

    if (search?.trim()) {
      qb.andWhere(
        `(
          LOWER(owner.fullName) LIKE LOWER(:s)
          OR LOWER(user.name) LIKE LOWER(:s)
          OR LOWER(user.email) LIKE LOWER(:s)
          OR LOWER(owner.identityNumber) LIKE LOWER(:s)
          OR LOWER(owner.phone) LIKE LOWER(:s)
        )`,
        { s: `%${search}%` },
      );
    }

    if (startDate) {
      qb.andWhere('owner.verifiedAt >= :sd', { sd: new Date(startDate) });
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      qb.andWhere('owner.verifiedAt <= :ed', { ed: e });
    }

    qb.orderBy('owner.verifiedAt', 'DESC');
    return qb;
  }

  async getVerificationHistory(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    return this.buildHistoryQuery(status, search, startDate, endDate).getMany();
  }

  // =========================================================
  // ADMIN → EXPORT EXCEL RIWAYAT VERIFIKASI
  // =========================================================
  async exportHistoryExcel(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const rows = await this.buildHistoryQuery(
      status,
      search,
      startDate,
      endDate,
    ).getMany();

    const fmt = (v?: Date | null) =>
      v ? new Date(v).toLocaleDateString('id-ID') : '-';

    const now = new Date();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Riwayat Verifikasi Owner');

    sheet.columns = [
      { header: 'Nama', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'No HP', key: 'phone', width: 18 },
      { header: 'NIK', key: 'identityNumber', width: 24 },
      { header: 'Alamat', key: 'address', width: 35 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Tanggal Verifikasi', key: 'verifiedAt', width: 18 },
      { header: 'Alasan Penolakan', key: 'rejectionReason', width: 35 },
      { header: 'Tanggal Export', key: 'exportDate', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    rows.forEach((o) => {
      sheet.addRow({
        name: o.user?.name ?? o.fullName ?? '-',
        email: o.user?.email ?? '-',
        phone: o.phone ?? '-',
        identityNumber: o.identityNumber ?? '-',
        address: o.address ?? '-',
        status:
          o.verificationStatus === PropertyOwnerVerificationStatus.APPROVED
            ? 'DISETUJUI'
            : 'DITOLAK',
        verifiedAt: fmt(o.verifiedAt),
        rejectionReason:
          o.verificationStatus === PropertyOwnerVerificationStatus.REJECTED
            ? (o.rejectionReason ?? '-')
            : '-',
        exportDate: now.toLocaleDateString('id-ID'),
      });
    });

    return workbook;
  }

  // =========================================================
  // ADMIN → EXPORT PDF RIWAYAT VERIFIKASI
  // =========================================================
  async exportHistoryPdf(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const rows = await this.buildHistoryQuery(
      status,
      search,
      startDate,
      endDate,
    ).getMany();

    const data = rows.map((o) => ({
      name: o.user?.name ?? o.fullName,
      email: o.user?.email ?? null,
      phone: o.phone,
      identityNumber: o.identityNumber,
      verificationStatus: o.verificationStatus,
      verifiedAt: o.verifiedAt ?? null,
      rejectionReason: o.rejectionReason ?? null,
    }));

    return this.pdfService.generatePropertyOwnerHistoryReport(data, {
      status,
      search,
      startDate,
      endDate,
    });
  }

  // =========================================================
  // ADMIN → DETAIL PENGAJUAN
  // =========================================================
  async getApplicationDetail(id: string) {
    const application = await this.propertyOwnerRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!application) {
      throw new NotFoundException('Pengajuan tidak ditemukan');
    }

    return application;
  }

  private async generateOwnerCode(): Promise<string> {
    const lastOwner = await this.propertyOwnerRepo.findOne({
      where: { ownerCode: Not(IsNull()) },
      order: { created_at: 'DESC' },
    });

    let nextNumber = 1;
    if (lastOwner?.ownerCode) {
      const parts = lastOwner.ownerCode.split('-');
      if (parts.length === 2) {
        nextNumber = parseInt(parts[1], 10) + 1;
      }
    }

    return `OWN-${String(nextNumber).padStart(4, '0')}`;
  }

  // =========================================================
  // ADMIN → APPROVE
  // =========================================================
  async approve(id: string, adminId: string) {
    const application = await this.propertyOwnerRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!application) {
      throw new NotFoundException('Pengajuan tidak ditemukan');
    }

    if (
      application.verificationStatus !==
      PropertyOwnerVerificationStatus.PENDING
    ) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    // ---------------------------------------------------------
    // UPDATE STATUS PENGAJUAN
    // ---------------------------------------------------------
    application.verificationStatus = PropertyOwnerVerificationStatus.APPROVED;
    application.verifiedAt = new Date();
    application.verifiedBy = adminId;
    application.rejectionReason = null as unknown as string;
    if (!application.ownerCode) {
      application.ownerCode = await this.generateOwnerCode();
    }

    await this.propertyOwnerRepo.save(application);

    // ---------------------------------------------------------
    // TAMBAH ROLE OWNER (selain PUBLIC)
    // ---------------------------------------------------------
    const user = application.user;

    if (user && !user.roles?.includes(PropertyRoleEnum.PROPERTY_OWNER)) {
      user.roles = [...(user.roles ?? []), PropertyRoleEnum.PROPERTY_OWNER];
      await this.userRepo.save(user);
    }

    // ---------------------------------------------------------
    // EMAIL NOTIFIKASI
    // ---------------------------------------------------------
    if (user?.email) {
      await this.mailService.sendPropertyOwnerApproved(user.email, user.name);
    }

    return { message: 'Pengajuan property owner berhasil disetujui' };
  }

  // =========================================================
  // ADMIN → REJECT
  // =========================================================
  async reject(id: string, dto: RejectPropertyOwnerDto) {
    const application = await this.propertyOwnerRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!application) {
      throw new NotFoundException('Pengajuan tidak ditemukan');
    }

    if (
      application.verificationStatus !==
      PropertyOwnerVerificationStatus.PENDING
    ) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    const reason = dto.reason.trim();

    // ---------------------------------------------------------
    // UPDATE STATUS PENGAJUAN
    // ---------------------------------------------------------
    application.verificationStatus = PropertyOwnerVerificationStatus.REJECTED;
    application.rejectionReason = reason;
    application.verifiedAt = new Date();

    await this.propertyOwnerRepo.save(application);

    // ---------------------------------------------------------
    // EMAIL NOTIFIKASI
    // ---------------------------------------------------------
    if (application.user?.email) {
      await this.mailService.sendPropertyOwnerRejected(
        application.user.email,
        application.user.name,
        reason,
      );
    }

    return { message: 'Pengajuan property owner berhasil ditolak' };
  }

  // =========================================================
  // QUERY OWNER (approved) + filter status suspend + pencarian
  // =========================================================
  private buildOwnersQuery(status?: string, search?: string) {
    const qb = this.propertyOwnerRepo
      .createQueryBuilder('owner')
      .leftJoinAndSelect('owner.user', 'user')
      .where('owner.verificationStatus = :st', {
        st: PropertyOwnerVerificationStatus.APPROVED,
      });

    if (status === 'suspended') {
      qb.andWhere('user.ownerSuspendedAt IS NOT NULL');
    } else if (status === 'active') {
      qb.andWhere('user.ownerSuspendedAt IS NULL');
    }

    if (search?.trim()) {
      qb.andWhere(
        `(
          LOWER(owner.fullName) LIKE LOWER(:s)
          OR LOWER(user.name) LIKE LOWER(:s)
          OR LOWER(user.email) LIKE LOWER(:s)
          OR LOWER(owner.phone) LIKE LOWER(:s)
          OR LOWER(owner.identityNumber) LIKE LOWER(:s)
        )`,
        { s: `%${search}%` },
      );
    }

    qb.orderBy('owner.verifiedAt', 'DESC');
    return qb;
  }

  // =========================================================
  // ADMIN → LIST OWNER (approved) + status suspend
  // =========================================================
  async listOwners(status?: string, search?: string) {
    const owners = await this.buildOwnersQuery(status, search).getMany();

    return owners.map((o) => ({
      id: o.id,
      userId: o.userId,
      fullName: o.fullName,
      phone: o.phone,
      email: o.user?.email ?? null,
      name: o.user?.name ?? o.fullName,
      verifiedAt: o.verifiedAt ?? null,
      suspended: !!o.user?.ownerSuspendedAt,
      suspendedAt: o.user?.ownerSuspendedAt ?? null,
      suspendReason: o.user?.ownerSuspendReason ?? null,
    }));
  }

  // =========================================================
  // ADMIN → DETAIL PROPERTY OWNER (approved)
  // =========================================================
  private mapOwnerDetail(o: PropertyOwner) {
    return {
      id: o.id,
      ownerCode: o.ownerCode,
      userId: o.userId,
      fullName: o.fullName,
      name: o.user?.name ?? o.fullName,
      email: o.user?.email ?? null,
      phone: o.phone,
      identityNumber: o.identityNumber,
      identityPhoto: o.identityPhoto ?? null,
      address: o.address,
      experience: o.experience ?? null,
      roles: o.user?.roles ?? [],
      isVerifiedEmail: o.user?.isVerified ?? false,
      verificationStatus: o.verificationStatus,
      verifiedAt: o.verifiedAt ?? null,
      createdAt: o.created_at,
      suspended: !!o.user?.ownerSuspendedAt,
      suspendedAt: o.user?.ownerSuspendedAt ?? null,
      suspendReason: o.user?.ownerSuspendReason ?? null,
    };
  }

  async getOwnerDetail(id: string) {
    const o = await this.propertyOwnerRepo.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!o) throw new NotFoundException('Property owner tidak ditemukan');
    return this.mapOwnerDetail(o);
  }

  // =========================================================
  // ADMIN → EXPORT EXCEL SELURUH PROPERTY OWNER
  // =========================================================
  async exportOwnersExcel(status?: string, search?: string) {
    const owners = await this.buildOwnersQuery(status, search).getMany();

    const fmt = (v?: Date | null) =>
      v ? new Date(v).toLocaleDateString('id-ID') : '-';

    const now = new Date();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Property Owner');

    sheet.columns = [
      { header: 'ID Owner', key: 'id', width: 20 },
      { header: 'Nama', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 32 },
      { header: 'No HP', key: 'phone', width: 18 },
      { header: 'NIK', key: 'identityNumber', width: 24 },
      { header: 'Alamat', key: 'address', width: 40 },
      { header: 'Pengalaman', key: 'experience', width: 30 },
      { header: 'Status Owner', key: 'status', width: 14 },
      { header: 'Tanggal Verifikasi', key: 'verifiedAt', width: 18 },
      { header: 'Alasan Suspend', key: 'suspendReason', width: 30 },
      { header: 'Tanggal Export', key: 'exportDate', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    owners.forEach((o) => {
      sheet.addRow({
        id: o.ownerCode || o.id,
        name: o.user?.name ?? o.fullName ?? '-',
        email: o.user?.email ?? '-',
        phone: o.phone ?? '-',
        identityNumber: o.identityNumber ?? '-',
        address: o.address ?? '-',
        experience: o.experience ?? '-',
        status: o.user?.ownerSuspendedAt ? 'DISUSPEND' : 'AKTIF',
        verifiedAt: fmt(o.verifiedAt),
        suspendReason: o.user?.ownerSuspendReason ?? '-',
        exportDate: now.toLocaleDateString('id-ID'),
      });
    });

    return workbook;
  }

  // =========================================================
  // ADMIN → EXPORT PDF SELURUH PROPERTY OWNER
  // =========================================================
  async exportOwnersPdf(status?: string, search?: string) {
    const owners = await this.buildOwnersQuery(status, search).getMany();

    const data = owners.map((o) => ({
      name: o.user?.name ?? o.fullName,
      email: o.user?.email ?? null,
      phone: o.phone,
      identityNumber: o.identityNumber,
      address: o.address,
      suspended: !!o.user?.ownerSuspendedAt,
      verifiedAt: o.verifiedAt ?? null,
    }));

    return this.pdfService.generatePropertyOwnersReport(data);
  }

  // =========================================================
  // ADMIN → EXPORT PDF DETAIL SATU PROPERTY OWNER
  // =========================================================
  async exportOwnerPdf(id: string, res: Response) {
    const detail = await this.getOwnerDetail(id);
    const buffer = await this.pdfService.generatePropertyOwnerDetailReport({
      id: detail.ownerCode || detail.id,
      userId: detail.userId,
      name: detail.name,
      email: detail.email,
      phone: detail.phone,
      identityNumber: detail.identityNumber,
      address: detail.address,
      experience: detail.experience,
      verificationStatus: detail.verificationStatus,
      verifiedAt: detail.verifiedAt,
      isVerifiedEmail: detail.isVerifiedEmail,
      suspended: detail.suspended,
      suspendedAt: detail.suspendedAt,
      suspendReason: detail.suspendReason,
      createdAt: detail.createdAt,
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="property-owner-${detail.id}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // =========================================================
  // ADMIN -> EXPORT SURAT PERSETUJUAN PENGAJUAN (SINGLE PDF)
  // =========================================================
  async exportSingleApplicationPdf(id: string, res: Response) {
    const application = await this.propertyOwnerRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!application) {
      throw new NotFoundException('Pengajuan property owner tidak ditemukan');
    }

    if (application.verificationStatus !== PropertyOwnerVerificationStatus.APPROVED) {
      throw new BadRequestException('Hanya pengajuan yang disetujui yang dapat dicetak suratnya');
    }

    const buffer = await this.pdfService.generatePropertyOwnerVerificationPDF({
      documentNumber: `PO-${application.id.substring(0, 8).toUpperCase()}`,
      name: application.fullName,
      email: application.user?.email || '-',
      nik: application.identityNumber,
      phone: application.phone,
      address: application.address,
      approvedAt: application.verifiedAt || new Date(),
    });

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="surat-persetujuan-${application.fullName.replace(/\s+/g, '-')}.pdf"`,
      'Content-Length': buffer.length,
    });

    res.end(buffer);
  }

  // =========================================================
  // ADMIN → SUSPEND ROLE PROPERTY OWNER
  // =========================================================
  async suspendOwner(userId: string, reason?: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    if (!user.roles?.includes(PropertyRoleEnum.PROPERTY_OWNER)) {
      throw new BadRequestException('User bukan property owner');
    }

    user.ownerSuspendedAt = new Date();
    user.ownerSuspendReason = reason?.trim() || null;
    await this.userRepo.save(user);

    if (user.email) {
      await this.mailService.sendPropertyOwnerSuspended(
        user.email,
        user.name,
        user.ownerSuspendReason,
      );
    }

    return { message: 'Property owner berhasil disuspend' };
  }

  // =========================================================
  // ADMIN → BUKA SUSPEND
  // =========================================================
  async unsuspendOwner(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User tidak ditemukan');

    user.ownerSuspendedAt = null;
    user.ownerSuspendReason = null;
    await this.userRepo.save(user);

    if (user.email) {
      await this.mailService.sendPropertyOwnerUnsuspended(
        user.email,
        user.name,
      );
    }

    return { message: 'Suspend property owner berhasil dibuka' };
  }
}
