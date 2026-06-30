import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { KioskDeletionRequest } from '../entities/kiosk-deletion-request.entity';
import { KioskDeletionStatus } from '../entities/kiosk-deletion-request.entity';
import * as ExcelJS from 'exceljs';

import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

import { RequestDeleteDto } from '../dto/request-delete.dto';
import { MailService } from 'src/common/services/mail.service';
import { KioskStatus } from 'src/common/enums/merchant/kiosk-status.enum';
import { PdfService } from 'src/common/services/pdf.service';
import { ZoneCategory } from 'src/modules/merchant/kiosks/entities/zone-category.entity';

import type { Response } from 'express';
import { MerchantProfile } from 'src/modules/merchant/merchants/entities/merchant-profile.entity';

@Injectable()
export class KioskDeletionService {
  constructor(
    @InjectRepository(KioskDeletionRequest)
    private readonly deletionRepo: Repository<KioskDeletionRequest>,

    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,

    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,

    @InjectRepository(ZoneCategory)
    private readonly categoryRepo: Repository<ZoneCategory>,

    @InjectRepository(MerchantProfile)
    private readonly merchantProfileRepo: Repository<MerchantProfile>,

    private readonly mailService: MailService,
    private readonly pdfService: PdfService,
  ) {}

// =========================================
// 1. MERCHANT REQUEST DELETE
// =========================================
async requestDelete(
  kioskAppId: string,
  userId: string,
  dto: RequestDeleteDto,
) {
  const app = await this.kioskAppRepo.findOne({
    where: {
      id: kioskAppId,
      user: { id: userId },
    },
    relations: {
      kiosk: true,
    },
  });

  if (!app) {
    throw new NotFoundException('Kiosk not found');
  }

  // 🔥 FIX: guard kiosk
  if (!app.kiosk) {
    throw new NotFoundException('Kiosk not found');
  }

  // 🔥 VALIDASI AGREE
  if (!dto.agree) {
    throw new BadRequestException('You must agree before submitting');
  }

  // 🔥 PERBAIKAN: VALIDASI NAMA - Gunakan businessName dari KioskApplication
  if (dto.confirmName !== app.businessName) {
    throw new BadRequestException('Kiosk name does not match');
  }

  // 🔥 CEK DUPLIKAT REQUEST
  const existing = await this.deletionRepo.findOne({
    where: {
      kiosk: { id: app.kiosk.id },
      status: KioskDeletionStatus.PENDING,
    },
  });

  if (existing) {
    throw new BadRequestException('Deletion request already pending');
  }

  const request = this.deletionRepo.create({
    user: { id: userId },
    kiosk: app.kiosk,
    confirmName: dto.confirmName,
    reason: dto.reason,
    status: KioskDeletionStatus.PENDING,
  });

  return this.deletionRepo.save(request);
}

  // =========================================
  // 2. ADMIN APPROVE REQUEST
  // =========================================
  private async generateDeletionCode(): Promise<string> {
    const latest = await this.deletionRepo.findOne({
      where: {},
      order: {
        created_at: 'DESC',
      },
    });

    let nextNumber = 1;

    if (latest?.deletionCode) {
      const lastNumber = parseInt(latest.deletionCode.replace('KDR-', ''), 10);

      if (!isNaN(lastNumber)) {
        nextNumber = lastNumber + 1;
      }
    }

    return `KDR-${String(nextNumber).padStart(6, '0')}`;
  }
  async approveRequest(requestId: string) {
    const request = await this.deletionRepo.findOne({
      where: { id: requestId },
      relations: {
        user: true,
        kiosk: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.status !== KioskDeletionStatus.PENDING) {
      throw new BadRequestException('Request already processed');
    }

    // 🔥 FIX: guard kiosk
    if (!request.kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    // 🔥 1. HAPUS KIOSK APPLICATION
    const app = await this.kioskAppRepo.findOne({
      where: {
        kiosk: { id: request.kiosk.id },
        user: { id: request.user.id },
      },
    });

    if (app) {
      await this.kioskAppRepo.remove(app);
    }

    // 🔥 2. RESET KIOSK
    request.kiosk.displayName = request.kiosk.code;

    // 🔥 FIX ENUM
    request.kiosk.status = KioskStatus.AVAILABLE;

    await this.kioskRepo.save(request.kiosk);

    if (!request.deletionCode) {
      request.deletionCode = await this.generateDeletionCode();
    }

    // 🔥 3. UPDATE REQUEST
    request.status = KioskDeletionStatus.APPROVED;
    request.processedAt = new Date();

    await this.deletionRepo.save(request);

    // 🔥 FIX EMAIL PARAM
    await this.mailService.sendDeletionApproved(
      request.user.email,
      request.user.name,
      request.kiosk.displayName ?? request.kiosk.code,
    );

    return request;
  }

  // =========================================
  // 3. ADMIN REJECT REQUEST
  // =========================================
  async rejectRequest(requestId: string, reason: string) {
    if (!reason) {
      throw new BadRequestException('Reason is required');
    }

    const request = await this.deletionRepo.findOne({
      where: { id: requestId },
      relations: {
        user: true,
        kiosk: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Request not found');
    }

    if (request.status !== KioskDeletionStatus.PENDING) {
      throw new BadRequestException('Request already processed');
    }

    // 🔥 FIX: guard kiosk
    if (!request.kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    request.status = KioskDeletionStatus.REJECTED;
    request.reason = reason;
    request.processedAt = new Date();

    await this.deletionRepo.save(request);

    await this.mailService.sendDeletionRejected(
      request.user.email,
      request.user.name,
      request.kiosk.displayName ?? request.kiosk.code,
      reason,
    );

    return request;
  }

  // =========================================
  // 3. MENGAMBIL STATUS UNTUK MERCHANT
  // =========================================
  async getDeletionStatus(kioskId: string, userId: string) {
    const request = await this.deletionRepo.findOne({
      where: {
        kiosk: { id: kioskId },
        user: { id: userId },
      },
      relations: {
        kiosk: true,
      },

      order: { created_at: 'DESC' }, // ambil terbaru
    });

    if (!request) {
      return {
        status: null,
        message: 'Belum ada pengajuan',
      };
    }

    return {
      id: request.id,
      status: request.status,
      reason: request.reason,
      confirmName: request.confirmName,
      processedAt: request.processedAt,
      kiosk: {
        id: request.kiosk?.id,
        name: request.kiosk?.displayName,
      },
    };
  }

  // =========================================
  // 4. ADMIN LIST REQUEST
  // =========================================
  async getAllRequests() {
    return this.deletionRepo.find({
      relations: {
        user: true,
        kiosk: true,
      },
      order: { created_at: 'DESC' },
    });
  }

  // =========================================
  // EXPORT RIWAYAT EXCEL
  // =========================================
  async exportExcel(status?: string, search?: string) {
    const qb = this.deletionRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.user', 'user')
      .leftJoinAndSelect('user.merchantProfile', 'merchantProfile')
      .leftJoinAndSelect('req.kiosk', 'kiosk');

    // ================= FILTER STATUS =================

    if (status) {
      qb.andWhere('req.status = :status', {
        status,
      });
    } else {
      qb.andWhere('req.status IN (:...statuses)', {
        statuses: ['approved', 'rejected'],
      });
    }

    // ================= SEARCH =================

    if (search) {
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

    qb.orderBy('req.created_at', 'DESC');

    const data = await qb.getMany();

    // ================= CATEGORY =================

    const categories = await this.categoryRepo.find();

    const categoryMap = new Map(
      categories.map((category) => [category.id, category.name]),
    );

    // ================= EXPORT INFO =================

    const now = new Date();

    const exportDate = now.toLocaleDateString('id-ID');

    const exportTime = now.toLocaleTimeString('id-ID');

    // ================= EXCEL =================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet('Deletion Requests');

    sheet.columns = [
      {
        header: 'User ID',
        key: 'userId',
        width: 40,
      },

      {
        header: 'Nama Merchant',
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
        header: 'Merchant ID',
        key: 'merchantId',
        width: 40,
      },

      {
        header: 'NIK',
        key: 'nik',
        width: 25,
      },

      {
        header: 'NIB',
        key: 'nib',
        width: 25,
      },

      {
        header: 'Tempat Lahir',
        key: 'birthPlace',
        width: 20,
      },

      {
        header: 'Tanggal Lahir',
        key: 'birthDate',
        width: 20,
      },

      {
        header: 'Alamat',
        key: 'address',
        width: 40,
      },

      {
        header: 'Kiosk ID',
        key: 'kioskId',
        width: 40,
      },

      {
        header: 'Kode Kios',
        key: 'code',
        width: 20,
      },

      {
        header: 'Nama Kios',
        key: 'kioskName',
        width: 30,
      },

      {
        header: 'Nama Usaha',
        key: 'businessName',
        width: 30,
      },

      {
        header: 'Deskripsi Usaha',
        key: 'businessDescription',
        width: 60,
      },

      {
        header: 'Produk Dijual',
        key: 'products',
        width: 40,
      },

      {
        header: 'Kategori',
        key: 'category',
        width: 25,
      },

      {
        header: 'Jam Buka',
        key: 'openHour',
        width: 15,
      },

      {
        header: 'Jam Tutup',
        key: 'closeHour',
        width: 15,
      },

      {
        header: 'Status Request',
        key: 'status',
        width: 15,
      },

      {
        header: 'Alasan Penghapusan',
        key: 'reason',
        width: 50,
      },

      {
        header: 'Konfirmasi Nama',
        key: 'confirmName',
        width: 25,
      },

      {
        header: 'Tanggal Request',
        key: 'createdAt',
        width: 25,
      },

      {
        header: 'Tanggal Diproses',
        key: 'processedAt',
        width: 25,
      },

      {
        header: 'Tanggal Export',
        key: 'exportDate',
        width: 20,
      },

      {
        header: 'Waktu Export',
        key: 'exportTime',
        width: 20,
      },
    ];

    sheet.getRow(1).font = {
      bold: true,
    };

    // ================= DATA =================

    for (const item of data) {
      const application = await this.kioskAppRepo.findOne({
        where: {
          kiosk: {
            id: item.kiosk?.id,
          },

          status: KioskApplicationStatus.APPROVED,
        },

        order: {
          approvedAt: 'DESC',
        },
      });

      sheet.addRow({
        userId: item.user?.id ?? '-',

        name: item.user?.name ?? '-',

        email: item.user?.email ?? '-',

        phone: item.user?.phone ?? '-',

        merchantId: item.user?.merchantProfile?.id ?? '-',

        nik: item.user?.merchantProfile?.nik ?? '-',

        nib: item.user?.merchantProfile?.nibNumber ?? '-',

        birthPlace: item.user?.merchantProfile?.birthPlace ?? '-',

        birthDate: item.user?.merchantProfile?.birthDate
          ? new Date(item.user.merchantProfile.birthDate).toLocaleDateString(
              'id-ID',
            )
          : '-',

        address: item.user?.merchantProfile?.address ?? '-',

        kioskId: item.kiosk?.id ?? '-',

        code: item.kiosk?.code ?? '-',

        kioskName: item.kiosk?.displayName ?? '-',

        businessName: application?.businessName ?? '-',

        businessDescription: application?.businessDescription ?? '-',

        products: application?.products ?? '-',

        category: application?.categoryId
          ? (categoryMap.get(application.categoryId) ?? '-')
          : '-',

        openHour: application?.openHour ?? '-',

        closeHour: application?.closeHour ?? '-',

        status: item.status?.toUpperCase() ?? '-',

        reason: item.reason ?? '-',

        confirmName: item.confirmName ?? '-',

        createdAt: item.created_at
          ? new Date(item.created_at).toLocaleString('id-ID')
          : '-',

        processedAt: item.processedAt
          ? new Date(item.processedAt).toLocaleString('id-ID')
          : '-',

        exportDate,

        exportTime,
      });
    }

    return workbook;
  }

  // =========================================
  // EXPORT PDFRIWAYAT PENGHAPUSAN
  // =========================================
  async exportPdf(status?: string, search?: string) {
    const qb = this.deletionRepo
      .createQueryBuilder('req')
      .leftJoinAndSelect('req.user', 'user')
      .leftJoinAndSelect('user.merchantProfile', 'merchantProfile')
      .leftJoinAndSelect('req.kiosk', 'kiosk');

    // ================= FILTER STATUS =================

    if (status) {
      qb.andWhere('req.status = :status', {
        status,
      });
    } else {
      qb.andWhere('req.status IN (:...statuses)', {
        statuses: ['approved', 'rejected'],
      });
    }

    // ================= SEARCH =================

    if (search) {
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

    qb.orderBy('req.created_at', 'DESC');

    const requests = await qb.getMany();

    const reportData = await Promise.all(
      requests.map(async (request) => {
        const application = await this.kioskAppRepo.findOne({
          where: {
            kiosk: {
              id: request.kiosk?.id,
            },
          },
        });

        return {
          deletionId: request.deletionCode ?? '-',

          userId: request.user?.userCode ?? '-',

          merchantId: request.user?.merchantProfile?.merchantCode ?? '-',

          kioskId: request.kiosk?.code ?? '-',

          name: request.user?.name ?? '-',

          email: request.user?.email ?? '-',

          phone: request.user?.phone ?? '-',

          businessName: application?.businessName ?? '-',

          kioskCode: request.kiosk?.code ?? '-',

          kioskName: request.kiosk?.displayName ?? request.kiosk?.code ?? '-',

          status: request.status,

          reason: request.reason ?? '-',

          createdAt: request.created_at,

          processedAt: request.processedAt,
        };
      }),
    );

    return this.pdfService.generateDeletionReport(reportData);
  }

  // =========================================
  // EXPORT PDF DETAIL RIWAYAT PENGHAPUSAN
  // =========================================

  async exportDeletionPdf(id: string, res: Response) {
    const request = await this.deletionRepo.findOne({
      where: {
        id,
      },
      relations: {
        user: true,
        kiosk: true,
      },
    });

    if (!request) {
      throw new NotFoundException('Deletion request not found');
    }

    const merchant = await this.merchantProfileRepo.findOne({
      where: {
        userId: request.user.id,
      },
    });

    const kioskApplication = await this.kioskAppRepo.findOne({
      where: {
        kiosk: {
          id: request.kiosk?.id,
        },
        user: {
          id: request.user.id,
        },
      },
    });

    const pdfBuffer = await this.pdfService.generateDeletionDetailPdf({
      // REQUEST
      requestId: request.deletionCode ?? '-',

      // USER
      userId: request.user?.userCode ?? '-',

      // MERCHANT
      merchantId: merchant?.merchantCode ?? '-',

      name: request.user?.name ?? '-',

      email: request.user?.email ?? '-',

      phone: request.user?.phone ?? '-',

      nik: merchant?.nik ?? '-',

      nib: merchant?.nibNumber ?? '-',

      birthPlace: merchant?.birthPlace ?? '-',

      birthDate: merchant?.birthDate,

      address: merchant?.address ?? '-',

      // BUSINESS
      businessName: kioskApplication?.businessName ?? '-',

      businessDescription: kioskApplication?.businessDescription ?? '-',

      // KIOSK
      kioskId: request.kiosk?.code ?? '-',

      kioskCode: request.kiosk?.code ?? '-',

      kioskName: request.kiosk?.displayName ?? request.kiosk?.code ?? '-',

      // STATUS
      status: request.status,

      reason: request.reason ?? '-',

      createdAt: request.created_at,

      processedAt: request.processedAt,
    });

    const now = new Date();

    const filename = `deletion-request-${now.toISOString().split('T')[0]}.pdf`;

    res.set({
      'Content-Type': 'application/pdf',

      'Content-Disposition': `attachment; filename="${filename}"`,

      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }
}
