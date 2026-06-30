import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PropertyDeletionRequest } from '../entities/property-deletion-request.entity';
import { Property } from '../../property/entities/property.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';

import { PropertyDeletionStatus } from 'src/common/enums/property/property-deletion-status.enum';
import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { MailService } from 'src/common/services/mail.service';
import { PdfService } from 'src/common/services/pdf.service';
import { RequestPropertyDeletionDto } from '../dto/owner/request-property-deletion.dto';

import type { Response } from 'express';
import * as ExcelJS from 'exceljs';

@Injectable()
export class PropertyDeletionService {
  constructor(
    @InjectRepository(PropertyDeletionRequest, 'property')
    private readonly deletionRepo: Repository<PropertyDeletionRequest>,
    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,
    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,
    private readonly mailService: MailService,
    private readonly pdfService: PdfService,
  ) {}

  private propertyLabel(p: Property) {
    return p.title || p.displayName || p.code || 'Property';
  }

  // =========================================================
  // OWNER → AJUKAN PENGHAPUSAN PROPERTY
  // =========================================================
  async requestDelete(
    userId: string,
    propertyId: string,
    dto: RequestPropertyDeletionDto,
  ) {
    const property = await this.propertyRepo.findOne({
      where: { id: propertyId, ownerId: userId },
    });
    if (!property) {
      throw new NotFoundException('Property tidak ditemukan');
    }

    if (property.status !== PropertyStatusEnum.APPROVED) {
      throw new BadRequestException(
        'Hanya property terverifikasi yang dapat diajukan penghapusan',
      );
    }

    if (!dto.agree) {
      throw new BadRequestException(
        'Anda harus menyetujui pernyataan sebelum mengajukan',
      );
    }

    const expectedName = this.propertyLabel(property);
    if (dto.confirmName.trim() !== expectedName.trim()) {
      throw new BadRequestException('Nama property tidak sesuai');
    }

    const existing = await this.deletionRepo.findOne({
      where: {
        propertyId,
        status: PropertyDeletionStatus.PENDING,
      },
    });
    if (existing) {
      throw new BadRequestException(
        'Sudah ada pengajuan penghapusan yang menunggu untuk property ini',
      );
    }

    const request = this.deletionRepo.create({
      userId,
      propertyId,
      propertyName: expectedName,
      confirmName: dto.confirmName,
      reason: dto.reason,
      status: PropertyDeletionStatus.PENDING,
    });

    return this.deletionRepo.save(request);
  }

  // =========================================================
  // OWNER → STATUS PENGAJUAN PROPERTY (terbaru)
  // =========================================================
  async getDeletionStatus(propertyId: string, userId: string) {
    const request = await this.deletionRepo.findOne({
      where: { propertyId, userId },
      order: { created_at: 'DESC' },
    });

    if (!request) {
      return { status: null as PropertyDeletionStatus | null };
    }

    return {
      id: request.id,
      status: request.status,
      reason: request.reason ?? null,
      rejectionReason: request.rejectionReason ?? null,
      confirmName: request.confirmName,
      processedAt: request.processedAt ?? null,
    };
  }

  // =========================================================
  // ADMIN → LIST PENGAJUAN (filter status + pencarian)
  // =========================================================
  async listRequests(status?: string, search?: string) {
    const qb = this.deletionRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.user', 'user');

    if (
      status === PropertyDeletionStatus.PENDING ||
      status === PropertyDeletionStatus.APPROVED ||
      status === PropertyDeletionStatus.REJECTED
    ) {
      qb.andWhere('req.status = :status', { status });
    }

    if (search?.trim()) {
      qb.andWhere(
        `(
          LOWER(req.propertyName) LIKE LOWER(:s)
          OR LOWER(user.name) LIKE LOWER(:s)
          OR LOWER(user.email) LIKE LOWER(:s)
        )`,
        { s: `%${search}%` },
      );
    }

    qb.orderBy('req.created_at', 'DESC');

    const rows = await qb.getMany();

    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      propertyId: r.propertyId ?? null,
      propertyName: r.propertyName,
      reason: r.reason ?? null,
      rejectionReason: r.rejectionReason ?? null,
      confirmName: r.confirmName,
      processedAt: r.processedAt ?? null,
      created_at: r.created_at,
      user: r.user
        ? {
            id: r.user.id,
            name: r.user.name,
            email: r.user.email,
            phone: r.user.phone ?? null,
          }
        : null,
    }));
  }

  // =========================================================
  // ADMIN → RIWAYAT (APPROVED + REJECTED) + filter
  // =========================================================
  private buildHistoryQuery(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const qb = this.deletionRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.user', 'user')
      .where('req.status IN (:...sts)', {
        sts: [
          PropertyDeletionStatus.APPROVED,
          PropertyDeletionStatus.REJECTED,
        ],
      });

    if (
      status === PropertyDeletionStatus.APPROVED ||
      status === PropertyDeletionStatus.REJECTED
    ) {
      qb.andWhere('req.status = :one', { one: status });
    }

    if (search?.trim()) {
      qb.andWhere(
        `(
          LOWER(req.propertyName) LIKE LOWER(:s)
          OR LOWER(user.name) LIKE LOWER(:s)
          OR LOWER(user.email) LIKE LOWER(:s)
        )`,
        { s: `%${search}%` },
      );
    }

    if (startDate) {
      qb.andWhere('req.processedAt >= :sd', { sd: new Date(startDate) });
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      qb.andWhere('req.processedAt <= :ed', { ed: e });
    }

    qb.orderBy('req.processedAt', 'DESC');
    return qb;
  }

  async getHistory(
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

    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      propertyName: r.propertyName,
      reason: r.reason ?? null,
      rejectionReason: r.rejectionReason ?? null,
      processedAt: r.processedAt ?? null,
      created_at: r.created_at,
      user: r.user
        ? { id: r.user.id, name: r.user.name, email: r.user.email }
        : null,
    }));
  }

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
    const sheet = workbook.addWorksheet('Riwayat Hapus Property');

    sheet.columns = [
      { header: 'Property', key: 'property', width: 30 },
      { header: 'Owner', key: 'owner', width: 22 },
      { header: 'Email Owner', key: 'email', width: 30 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Alasan Owner', key: 'reason', width: 35 },
      { header: 'Alasan Penolakan', key: 'rejection', width: 35 },
      { header: 'Tanggal Diajukan', key: 'createdAt', width: 18 },
      { header: 'Tanggal Keputusan', key: 'processedAt', width: 18 },
      { header: 'Tanggal Export', key: 'exportDate', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    rows.forEach((r) => {
      const approved = r.status === PropertyDeletionStatus.APPROVED;
      sheet.addRow({
        property: r.propertyName ?? '-',
        owner: r.user?.name ?? '-',
        email: r.user?.email ?? '-',
        status: approved ? 'DISETUJUI' : 'DITOLAK',
        reason: r.reason ?? '-',
        rejection: approved ? '-' : (r.rejectionReason ?? '-'),
        createdAt: fmt(r.created_at),
        processedAt: fmt(r.processedAt),
        exportDate: now.toLocaleDateString('id-ID'),
      });
    });

    return workbook;
  }

  async exportHistoryPdfResponse(
    res: Response,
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

    const data = rows.map((r) => ({
      propertyName: r.propertyName,
      ownerName: r.user?.name ?? null,
      email: r.user?.email ?? null,
      status: r.status,
      processedAt: r.processedAt ?? null,
      rejectionReason: r.rejectionReason ?? null,
    }));

    const buffer = await this.pdfService.generatePropertyDeletionHistoryReport(
      data,
      { status, search, startDate, endDate },
    );
    const date = new Date().toISOString().split('T')[0];
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="riwayat-hapus-property-${date}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // =========================================================
  // ADMIN → EXPORT PDF DETAIL SATU PENGAJUAN
  // =========================================================
  async exportDeletionPdf(id: string, res: Response) {
    const req = await this.deletionRepo.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!req) throw new NotFoundException('Pengajuan tidak ditemukan');

    const buffer = await this.pdfService.generatePropertyDeletionDetailReport({
      propertyId: req.propertyId ?? null,
      propertyName: req.propertyName,
      status: req.status,
      reason: req.reason ?? null,
      rejectionReason: req.rejectionReason ?? null,
      userId: req.user?.id ?? null,
      ownerName: req.user?.name ?? null,
      ownerEmail: req.user?.email ?? null,
      ownerPhone: req.user?.phone ?? null,
      createdAt: req.created_at,
      processedAt: req.processedAt ?? null,
    });

    const date = new Date().toISOString().split('T')[0];
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="hapus-property-${id}-${date}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // =========================================================
  // ADMIN → SETUJUI (hapus property permanen + email)
  // =========================================================
  async approveRequest(id: string) {
    const request = await this.deletionRepo.findOne({
      where: { id },
      relations: { user: true, property: true },
    });
    if (!request) throw new NotFoundException('Pengajuan tidak ditemukan');

    if (request.status !== PropertyDeletionStatus.PENDING) {
      throw new BadRequestException('Pengajuan sudah diproses');
    }

    const propertyName =
      request.propertyName ||
      (request.property ? this.propertyLabel(request.property) : 'Property');

    // Tandai disetujui (simpan dulu sebelum property dihapus)
    request.status = PropertyDeletionStatus.APPROVED;
    request.processedAt = new Date();
    request.propertyName = propertyName;
    await this.deletionRepo.save(request);

    // Hapus property secara PERMANEN (cascade ke order/review/foto/pannellum/pembayaran).
    // FK property_id pada pengajuan = SET NULL, baris pengajuan tetap menjadi riwayat.
    if (request.propertyId) {
      await this.propertyRepo.delete(request.propertyId);
    }

    if (request.user?.email) {
      try {
        await this.mailService.sendPropertyDeletionApproved(
          request.user.email,
          request.user.name,
          propertyName,
        );
      } catch (e) {
        console.error('Email approve penghapusan gagal:', e);
      }
    }

    return {
      message: 'Pengajuan disetujui & property dihapus permanen dari sistem',
    };
  }

  // =========================================================
  // ADMIN → TOLAK (property tidak dihapus + email + alasan)
  // =========================================================
  async rejectRequest(id: string, reason: string) {
    if (!reason || !reason.trim()) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }

    const request = await this.deletionRepo.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!request) throw new NotFoundException('Pengajuan tidak ditemukan');

    if (request.status !== PropertyDeletionStatus.PENDING) {
      throw new BadRequestException('Pengajuan sudah diproses');
    }

    request.status = PropertyDeletionStatus.REJECTED;
    request.rejectionReason = reason.trim();
    request.processedAt = new Date();
    await this.deletionRepo.save(request);

    if (request.user?.email) {
      try {
        await this.mailService.sendPropertyDeletionRejected(
          request.user.email,
          request.user.name,
          request.propertyName,
          reason.trim(),
        );
      } catch (e) {
        console.error('Email reject penghapusan gagal:', e);
      }
    }

    return { message: 'Pengajuan ditolak & pemberitahuan dikirim ke owner' };
  }
}
