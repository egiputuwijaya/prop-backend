import { InjectRepository } from '@nestjs/typeorm';
import {
  KioskApplication,
  KioskApplicationStatus,
} from '../entities/kiosk-application.entity';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { In, IsNull, Not, Repository } from 'typeorm';
import { UpdateKioskApplicationDto } from '../dto/update-kiosk-application.dto';
import { PdfService } from 'src/common/services/pdf.service';
import { MailService } from 'src/common/services/mail.service';
import * as ExcelJS from 'exceljs';
import slugify from 'slugify';
import { ZoneCategory } from 'src/modules/merchant/kiosks/entities/zone-category.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';
import { KioskStatus } from 'src/common/enums/merchant/kiosk-status.enum';
import { ProductPhoto } from '../entities/product-photo.entity';
import * as path from 'path';
import type { Response } from 'express';
import { QrService } from 'src/common/services/qr.service';

@Injectable()
export class MerchantKioskApplicationsService {
  constructor(
    @InjectRepository(KioskApplication)
    private readonly repo: Repository<KioskApplication>,

    @InjectRepository(Kiosk)
    private readonly kioskRepository: Repository<Kiosk>,
    @InjectRepository(ProductPhoto)
    private readonly productPhotoRepo: Repository<ProductPhoto>,

    private readonly pdfService: PdfService,
    private readonly mailService: MailService,
    private readonly qrService: QrService,

    @InjectRepository(ZoneCategory)
    private readonly categoryRepo: Repository<ZoneCategory>,
  ) {}

  // ====================
  // MEMBUAT DRAFT PENGAJUAN (MERCHANT)
  // ====================
  async createDraft(userId: string) {
    // cek apakah sudah ada draft
    const existing = await this.repo.findOne({
      where: {
        user: { id: userId },
        status: KioskApplicationStatus.DRAFT,
      },
    });

    if (existing) return existing;

    const draft = this.repo.create({
      user: { id: userId },
      status: KioskApplicationStatus.DRAFT,
    });

    return this.repo.save(draft);
  }
  // ====================
  // MENGAMBIL DRAFT TERBARU (MERCHANT)
  // ====================
  async getDraft(userId: string) {
    const draft = await this.repo.findOne({
      where: {
        user: { id: userId },
        status: KioskApplicationStatus.DRAFT,
      },

      relations: {
        user: {
          merchantProfile: true,
        },

        kiosk: {
          zone: {
            location: true,

            rules: {
              category: true,
            },
          },
        },

        productPhotos: true,
      },
    });

    if (!draft) return null;

    // =========================
    // VALIDASI KIOS TERBARU
    // =========================

    let kiosk = draft.kiosk || null;

    if (kiosk) {
      const freshKiosk = await this.kioskRepository.findOne({
        where: {
          id: kiosk.id,
        },

        relations: {
          zone: {
            location: true,
          },
        },
      });

      // =========================
      // CEK PENDING USER TERHADAP KIOS
      // =========================

      const pendingApplication = await this.repo.findOne({
        where: {
          user: { id: userId },

          kiosk: {
            id: kiosk.id,
          },

          status: KioskApplicationStatus.PENDING,
        },

        order: {
          created_at: 'DESC',
        },
      });

      // =========================
      // JIKA:
      // - KIOS SUDAH TIDAK AVAILABLE
      // - DAN USER TIDAK PUNYA PENDING
      //
      // MAKA RESET KIOS PADA DRAFT
      // =========================

      if (
        freshKiosk?.status?.toLowerCase() !== 'available' &&
        !pendingApplication
      ) {
        draft.kiosk = null as any;

        await this.repo.save(draft);

        kiosk = null;
      } else {
        kiosk = freshKiosk || kiosk;
      }
    }

    // =========================
    // RETURN RESPONSE
    // =========================

    return {
      id: draft.id,
      categoryId: draft.categoryId || null,

      // ================= USER =================
      user: {
        name: draft.user?.name || null,

        email: draft.user?.email || null,

        phone: draft.user?.phone || null,
      },

      // ================= MERCHANT PROFILE =================
      merchantProfile: {
        nik: draft.user?.merchantProfile?.nik || null,

        birthPlace: draft.user?.merchantProfile?.birthPlace || null,

        birthDate: draft.user?.merchantProfile?.birthDate || null,

        address: draft.user?.merchantProfile?.address || null,

        nibNumber: draft.user?.merchantProfile?.nibNumber || null,

        ktpFile: draft.user?.merchantProfile?.ktpFile || null,

        nibFile: draft.user?.merchantProfile?.nibFile || null,
      },

      // ================= STEP 2 =================
      kioskId: kiosk?.id || null,

      selectedZoneId: kiosk?.zone?.id || null,

      kiosk: kiosk || null,

      // ================= STEP 3 =================
      businessName: draft.businessName,

      businessDescription: draft.businessDescription,

      products: draft.products,

      openHour: draft.openHour,

      closeHour: draft.closeHour,

      // ================= SOCIAL MEDIA =================
      facebook: draft.facebook,

      instagram: draft.instagram,

      tiktok: draft.tiktok,

      // ================= RENTAL =================
      priceMonthly: draft.priceMonthly,

      areaSqm: draft.areaSqm,

      contractMinMonths: draft.contractMinMonths,

      facilities: draft.facilities,

      // ================= MEDIA =================
      logoUrl: draft.logoUrl,

      productPhotos:
        draft.productPhotos?.map((p) => ({
          id: p.id,

          filePath: p.filePath,

          caption: p.caption,

          order: p.order,
        })) || [],
    };
  }

  // ====================
  // UPDATED DRAFT TERBARU (MERCHANT)
  // ====================
  async updateDraft(
    id: string,
    userId: string,
    dto: UpdateKioskApplicationDto,
  ) {
    const draft = await this.repo.findOne({
      where: {
        id,
        user: { id: userId },
        status: KioskApplicationStatus.DRAFT,
      },
    });

    if (!draft) {
      throw new NotFoundException('Draft tidak ditemukan');
    }

    // =========================
    // EXTRACT
    // =========================

    const { kioskId, ...rest } = dto;

    // =========================
    // ALLOWED FIELDS
    // =========================

    const allowedFields = [
      // STEP 1
      'categoryId',

      // STEP 3
      'businessName',
      'businessDescription',
      'products',
      'openHour',
      'closeHour',

      // SOCIAL MEDIA
      'facebook',
      'instagram',
      'tiktok',

      // RENTAL
      'priceMonthly',
      'areaSqm',
      'contractMinMonths',
      'facilities',

      // MEDIA
      'logoUrl',
    ];

    // =========================
    // MAPPING FIELDS
    // =========================

    allowedFields.forEach((field) => {
      const value = (rest as any)[field];

      if (value !== undefined && value !== null && value !== '') {
        (draft as any)[field] = value;
      }
    });

    // =========================
    // KIOSK RELATION
    // =========================

    if (kioskId) {
      draft.kiosk = {
        id: kioskId,
      } as any;
    }

    // =========================
    // SAVE
    // =========================

    return this.repo.save(draft);
  }

  // ====================
  // APPLY KIOS (MERCHANT)
  // ====================
  async apply(id: string, userId: string) {
    const draft = await this.repo.findOne({
      where: {
        id,
        user: { id: userId },
        status: KioskApplicationStatus.DRAFT,
      },
      relations: {
        kiosk: true,
        productPhotos: true,
      },
    });

    if (!draft) {
      throw new NotFoundException('Draft tidak ditemukan');
    }

    // 🔥 VALIDASI MINIMAL
    if (!draft.kiosk) {
      throw new BadRequestException('Kios belum dipilih');
    }

    if (!draft.businessName) {
      throw new BadRequestException('Nama usaha wajib diisi');
    }

    // 🔥 VALIDASI FOTO (WAJIB SEKARANG)
    if (!draft.productPhotos || draft.productPhotos.length === 0) {
      throw new BadRequestException('Minimal 1 foto produk wajib diupload');
    }

    if (draft.productPhotos.length > 3) {
      throw new BadRequestException('Maksimal 3 foto produk');
    }

    // 🔥 ubah status
    draft.status = KioskApplicationStatus.PENDING;

    return this.repo.save(draft);
  }

  // ====================
  // CEK BISA APPLY ATAU TIDAK (MERCHANT)
  // ====================
  async canApplyKiosk(userId: string, kioskId: string) {
    // =========================
    // CEK STATUS KIOS TERKINI
    // =========================
    const kiosk = await this.kioskRepository.findOne({
      where: {
        id: kioskId,
      },
    });

    // =========================
    // JIKA KIOS SUDAH AVAILABLE
    // MAKA JANGAN TERKUNCI OLEH
    // HISTORY APPLICATION LAMA
    // =========================
    if (kiosk?.status?.toLowerCase() === 'available') {
      const pending = await this.repo.findOne({
        where: {
          user: { id: userId },
          kiosk: { id: kioskId },
          status: KioskApplicationStatus.PENDING,
        },

        order: {
          created_at: 'DESC',
        },
      });

      // =========================
      // USER SENDIRI SEDANG PENDING
      // =========================
      if (pending) {
        return {
          allowed: true,
          status: 'pending_by_you',
          reason: 'Sedang Anda ajukan',
        };
      }

      // =========================
      // KIOS BENAR-BENAR TERSEDIA
      // =========================
      return {
        allowed: true,
        status: 'available',
      };
    }

    // =========================
    // CEK HISTORY APPLICATION
    // =========================
    const last = await this.repo.findOne({
      where: {
        user: { id: userId },
        kiosk: { id: kioskId },

        status: In([
          KioskApplicationStatus.PENDING,
          KioskApplicationStatus.APPROVED,
          KioskApplicationStatus.REJECTED,
        ]),
      },

      order: {
        created_at: 'DESC',
      },
    });

    // =========================
    // TIDAK ADA HISTORY
    // =========================
    if (!last) {
      return {
        allowed: false,
        status: 'occupied',
        reason: 'Kios sudah terisi',
      };
    }

    // =========================
    // USER SENDIRI SEDANG PENDING
    // =========================
    if (last.status === KioskApplicationStatus.PENDING) {
      return {
        allowed: true,
        status: 'pending_by_you',
        reason: 'Sedang Anda ajukan',
      };
    }

    // =========================
    // SUDAH APPROVED
    // =========================
    if (last.status === KioskApplicationStatus.APPROVED) {
      return {
        allowed: false,
        status: 'occupied',
        reason: 'Kios sudah kamu miliki',
      };
    }

    // =========================
    // REJECTED + COOLDOWN
    // =========================
    if (last.status === KioskApplicationStatus.REJECTED) {
      const diff = Date.now() - new Date(last.updated_at).getTime();

      const hours = diff / (1000 * 60 * 60);

      if (hours < 24) {
        return {
          allowed: false,
          status: 'cooldown',
          reason: `Coba lagi dalam ${Math.ceil(24 - hours)} jam`,
        };
      }
    }

    // =========================
    // DEFAULT AVAILABLE
    // =========================
    return {
      allowed: true,
      status: 'available',
    };
  }

  // ====================
  //MENGAMBIL SELURUH PENGAJUAN (ADMIN)
  // ====================

  async getAll(status?: string) {
    const qb = this.repo
      .createQueryBuilder('app')

      // =========================
      // USER
      // =========================
      .leftJoinAndSelect('app.user', 'user')

      // =========================
      // MERCHANT PROFILE
      // =========================
      .leftJoinAndSelect('user.merchantProfile', 'merchantProfile')

      // =========================
      // KIOSK
      // =========================
      .leftJoinAndSelect('app.kiosk', 'kiosk')
      .leftJoinAndSelect('kiosk.pannellums', 'pannellums')

      // =========================
      // PRODUCT PHOTOS
      // =========================
      .leftJoinAndSelect('app.productPhotos', 'productPhotos');

    if (status) {
      qb.andWhere('app.status = :status', {
        status,
      });
    }

    return qb.orderBy('app.created_at', 'DESC').getMany();
  }

  // ====================
  // MENGAMBIL DETAIL PENGAJUAN BERDASARKAN ID (ADMIN)
  // ====================
  async getById(id: string) {
    const app = await this.repo.findOne({
      where: { id },
      relations: {
        user: true,
        kiosk: true,
        productPhotos: true,
      },
    });

    if (!app) throw new NotFoundException();

    return {
      id: app.id,
      status: app.status,

      user: {
        id: app.user?.id,
        name: app.user?.name,
        email: app.user?.email,
      },

      kiosk: app.kiosk,

      businessName: app.businessName,
      businessDescription: app.businessDescription,

      productPhotos: app.productPhotos?.map((p) => ({
        id: p.id,
        filePath: p.filePath,
        caption: p.caption,
        order: p.order,
      })),
    };
  }

  // ====================
  // MENGAMBIL HISTORI (ADMIN)
  // ====================
  async getHistory() {
    return this.repo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .leftJoinAndSelect('app.kiosk', 'kiosk')
      .leftJoinAndSelect('app.productPhotos', 'productPhotos')
      .where('app.status IN (:...statuses)', {
        statuses: [
          KioskApplicationStatus.APPROVED,
          KioskApplicationStatus.REJECTED,
        ],
      })
      .orderBy('app.updated_at', 'DESC')
      .getMany();
  }

  // ====================
  // APPROVED PENGAJUAN (ADMIN)
  // ====================
  private async generateApplicationCode(): Promise<string> {
    const lastApplication = await this.repo.findOne({
      where: {
        applicationCode: Not(IsNull()),
      },
      order: {
        created_at: 'DESC',
      },
    });

    let nextNumber = 1;

    if (lastApplication?.applicationCode) {
      nextNumber =
        parseInt(lastApplication.applicationCode.replace('APP-', ''), 10) + 1;
    }

    return `APP-${String(nextNumber).padStart(6, '0')}`;
  }
  async approve(id: string, adminId: string) {
    const app = await this.repo.findOne({
      where: { id },
      relations: {
        user: {
          merchantProfile: true,
        },

        kiosk: {
          zone: true,
        },

        category: true,

        productPhotos: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Pengajuan tidak ditemukan');
    }

    // ================= VALIDASI =================
    if (app.status !== KioskApplicationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    if (!app.kiosk) {
      throw new BadRequestException('Kios belum dipilih');
    }

    if (
      !app.user?.merchantProfile?.nik ||
      !app.user?.merchantProfile?.address
    ) {
      throw new BadRequestException(
        'Data belum lengkap (NIK / alamat wajib diisi)',
      );
    }

    if (!app.user) {
      throw new BadRequestException('User tidak ditemukan');
    }

    if (!app.businessName || !app.businessName.trim()) {
      throw new BadRequestException('Nama usaha wajib diisi sebelum approve');
    }

    app.businessName = app.businessName.trim();

    if (!app.productPhotos || app.productPhotos.length === 0) {
      throw new BadRequestException('Foto produk belum diupload');
    }

    if (app.productPhotos.length > 3) {
      throw new BadRequestException('Jumlah foto produk tidak valid');
    }

    // ================= GENERATE APPLICATION CODE =================

    if (!app.applicationCode) {
      app.applicationCode = await this.generateApplicationCode();
    }

    // ================= UPDATE STATUS =================
    app.status = KioskApplicationStatus.APPROVED;

    app.approvedAt = new Date();

    // ================= GENERATE SLUG =================
    const baseSlug = slugify(app.businessName || 'kiosk', {
      lower: true,
      strict: true,
    });

    app.slug = `${baseSlug}-${Date.now()}`;

    await this.repo.save(app);

    // ================= UPDATE KIOSK =================
    await this.kioskRepository.update(app.kiosk.id, {
      displayName: app.businessName,
      status: KioskStatus.BOOKED,
    });

    const documentNumber = `DOC-${Date.now()}`;

    const pdfBuffer = await this.pdfService.generateMerchantApprovalPDF({
      name: app.user.name,
      nik: app.user?.merchantProfile?.nik || '-',
      nib: app.user?.merchantProfile?.nibNumber || '-',
      address: app.user?.merchantProfile?.address || '-',
      kioskCode: app.kiosk?.code || '-',
      businessName: app.businessName || '-',
      product: app.products || '-',
      category: app.category?.name || '-',
    });

    const qrBuffer = await this.qrService.generateKioskVerificationQr(
      app.kiosk.code,
    );

    await this.mailService.sendMerchantApprovedWithAttachment(
      app.user.email,
      app.user.name,
      pdfBuffer,
      qrBuffer,
      documentNumber,
      app.kiosk.code,
    );
    return {
      message: 'Pengajuan berhasil di-approve',
    };
  }

  // ====================
  // UPLOAD FOTO PRODUK
  // ====================
  async uploadProductPhoto(
    kioskApplicationId: string,
    filePath: string,
    caption: string,
  ) {
    // 🔍 ambil application + foto existing
    const app = await this.repo.findOne({
      where: { id: kioskApplicationId },
      relations: {
        productPhotos: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Application tidak ditemukan');
    }

    // 🔥 validasi caption
    if (!caption || !caption.trim()) {
      throw new BadRequestException('Caption wajib diisi');
    }

    // 🔥 validasi max 3 foto
    if (app.productPhotos && app.productPhotos.length >= 3) {
      throw new BadRequestException('Maksimal 3 foto produk');
    }

    // 🔥 tentukan urutan otomatis
    const nextOrder = (app.productPhotos?.length || 0) + 1;

    // 🔥 ambil filename saja
    const filename = path.basename(filePath);

    // 🔥 simpan ke database
    const photo = this.productPhotoRepo.create({
      // hanya simpan nama file
      filePath: filename,

      caption: caption.trim(),

      order: nextOrder,

      kioskApplication: app,
    });

    await this.productPhotoRepo.save(photo);

    return {
      message: 'Foto berhasil diupload',
      data: photo,
    };
  }

  // ====================
  // HAPUS FOTO PRODUK
  // ====================
  async removeProductPhoto(id: string) {
    const photo = await this.productPhotoRepo.findOne({
      where: { id },
    });

    if (!photo) {
      throw new NotFoundException('Foto tidak ditemukan');
    }

    await this.productPhotoRepo.remove(photo);

    return {
      message: 'Foto berhasil dihapus',
    };
  }

  // ====================
  // REJECT PENAGAJUAN KIOS (ADMIN)
  // ====================
  async reject(id: string, reason: string, adminId: string) {
    const app = await this.repo.findOne({
      where: { id },
      relations: {
        user: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Pengajuan tidak ditemukan');
    }

    if (!reason) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }

    // ================= UPDATE =================
    app.status = KioskApplicationStatus.REJECTED;
    app.rejectionReason = reason;

    await this.repo.save(app);

    // ================= EMAIL =================
    if (app.user?.email) {
      await this.mailService.sendMerchantRejected(
        app.user.email,
        app.user.name,
        reason,
      );
    }

    return {
      message: 'Pengajuan berhasil ditolak',
    };
  }

  // ====================
  // EXPORT EXCEL RIWAYAT ADMIN
  // ====================
  async exportExcel(status?: string, search?: string) {
    const qb = this.repo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .leftJoinAndSelect('user.merchantProfile', 'merchantProfile')
      .leftJoinAndSelect('app.kiosk', 'kiosk')
      .leftJoinAndSelect('app.category', 'category');

    // ================= FILTER STATUS =================

    if (status) {
      qb.andWhere('app.status = :status', {
        status,
      });
    } else {
      qb.andWhere('app.status IN (:...statuses)', {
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

    qb.orderBy('app.updated_at', 'DESC');

    const data = await qb.getMany();

    // ================= HELPER =================

    const formatDate = (value?: Date | null) => {
      if (!value) return '-';

      return new Date(value).toLocaleDateString('id-ID');
    };

    const now = new Date();

    const exportDate = now.toLocaleDateString('id-ID');

    const exportTime = now.toLocaleTimeString('id-ID');

    // ================= EXCEL =================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet('Kiosk Applications');

    sheet.columns = [
      {
        header: 'User Code',
        key: 'userId',
        width: 20,
      },
      { header: 'Nama', key: 'name', width: 25 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'No HP', key: 'phone', width: 20 },

      {
        header: 'Merchant Code',
        key: 'merchantId',
        width: 20,
      },
      { header: 'NIK', key: 'nik', width: 25 },
      { header: 'NIB', key: 'nib', width: 25 },
      { header: 'Tempat Lahir', key: 'birthPlace', width: 20 },
      { header: 'Tanggal Lahir', key: 'birthDate', width: 18 },
      { header: 'Alamat', key: 'address', width: 40 },

      {
        header: 'Status Verifikasi Merchant',
        key: 'verificationStatus',
        width: 25,
      },
      {
        header: 'Status Akses Merchant',
        key: 'accessStatus',
        width: 25,
      },

      {
        header: 'Tanggal Approve Merchant',
        key: 'merchantApprovedAt',
        width: 20,
      },

      {
        header: 'Tanggal Suspend Merchant',
        key: 'merchantSuspendedAt',
        width: 20,
      },

      {
        header: 'Alasan Suspend Merchant',
        key: 'merchantSuspendReason',
        width: 40,
      },

      {
        header: 'Application Code',
        key: 'applicationId',
        width: 20,
      },

      { header: 'Nama Usaha', key: 'businessName', width: 30 },
      { header: 'Slug', key: 'slug', width: 30 },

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
        header: 'Facebook',
        key: 'facebook',
        width: 30,
      },

      {
        header: 'Instagram',
        key: 'instagram',
        width: 30,
      },

      {
        header: 'TikTok',
        key: 'tiktok',
        width: 30,
      },

      {
        header: 'Kategori',
        key: 'category',
        width: 25,
      },

      {
        header: 'ID Kios',
        key: 'kioskId',
        width: 40,
      },

      {
        header: 'Kode Kios',
        key: 'kioskCode',
        width: 20,
      },

      {
        header: 'Nama Kios',
        key: 'kioskName',
        width: 25,
      },

      {
        header: 'Status Pengajuan',
        key: 'status',
        width: 20,
      },

      {
        header: 'Tanggal Submit',
        key: 'submittedAt',
        width: 20,
      },

      {
        header: 'Tanggal Approve Pengajuan',
        key: 'approvedAt',
        width: 20,
      },

      {
        header: 'Tanggal Reject Pengajuan',
        key: 'rejectedAt',
        width: 20,
      },

      {
        header: 'Alasan Reject',
        key: 'rejectionReason',
        width: 40,
      },

      {
        header: 'Dibuat',
        key: 'createdAt',
        width: 20,
      },

      {
        header: 'Diperbarui',
        key: 'updatedAt',
        width: 20,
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

    data.forEach((item) => {
      sheet.addRow({
        userId: item.user?.userCode ?? '-',

        name: item.user?.name ?? '-',

        email: item.user?.email ?? '-',

        phone: item.user?.phone ?? '-',

        merchantId: item.user?.merchantProfile?.merchantCode ?? '-',

        nik: item.user?.merchantProfile?.nik ?? '-',

        nib: item.user?.merchantProfile?.nibNumber ?? '-',

        birthPlace: item.user?.merchantProfile?.birthPlace ?? '-',

        birthDate: formatDate(item.user?.merchantProfile?.birthDate),

        address: item.user?.merchantProfile?.address ?? '-',

        verificationStatus:
          item.user?.merchantProfile?.verificationStatus ?? '-',

        accessStatus: item.user?.merchantProfile?.accessStatus ?? '-',

        merchantApprovedAt: formatDate(item.user?.merchantProfile?.approvedAt),

        merchantSuspendedAt: formatDate(
          item.user?.merchantProfile?.suspendedAt,
        ),

        merchantSuspendReason: item.user?.merchantProfile?.suspendReason ?? '-',

        applicationId: item.applicationCode ?? '-',

        businessName: item.businessName ?? '-',

        slug: item.slug ?? '-',

        businessDescription: item.businessDescription ?? '-',

        products: item.products ?? '-',

        openHour: item.openHour ?? '-',

        closeHour: item.closeHour ?? '-',

        facebook: item.facebook ?? '-',

        instagram: item.instagram ?? '-',

        tiktok: item.tiktok ?? '-',

        category: item.category?.name ?? '-',

        kioskId: item.kiosk?.id ?? '-',

        kioskCode: item.kiosk?.code ?? '-',

        kioskName: item.kiosk?.displayName ?? item.kiosk?.code ?? '-',

        status: item.status?.toUpperCase() ?? '-',

        submittedAt: formatDate(item.submittedAt),

        approvedAt: formatDate(item.approvedAt),

        rejectedAt: formatDate(item.rejectedAt),

        rejectionReason: item.rejectionReason ?? '-',

        createdAt: formatDate(item.created_at),

        updatedAt: formatDate(item.updated_at),

        exportDate,

        exportTime,
      });
    });

    return workbook;
  }

  // ====================
  // EXPORT PDF RIWAYAT ADMIN SELURUH
  // ====================
  async exportKioskApplicationsPdf(status?: string, search?: string) {
    const qb = this.repo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .leftJoinAndSelect('user.merchantProfile', 'merchantProfile')
      .leftJoinAndSelect('app.kiosk', 'kiosk');

    if (status) {
      qb.andWhere('app.status = :status', {
        status,
      });
    } else {
      qb.andWhere('app.status IN (:...statuses)', {
        statuses: ['approved', 'rejected'],
      });
    }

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

    qb.orderBy('app.updated_at', 'DESC');

    const applications = await qb.getMany();

    const reportData = applications.map((item) => ({
      userId: item.user?.userCode ?? '-',

      name: item.user?.name ?? '-',

      email: item.user?.email ?? '-',

      phone: item.user?.phone ?? '-',

      merchantId: item.user?.merchantProfile?.merchantCode ?? '-',

      applicationId: item.applicationCode ?? '-',

      businessName: item.businessName ?? '-',

      products: item.products ?? '-',

      kioskCode: item.kiosk?.code ?? '-',

      status: item.status,

      updatedAt: item.updated_at,
    }));

    return this.pdfService.generateKioskApplicationsReport(reportData, {
      status,
      search,
    });
  }
  // =========================
  // EXPORT PDF DETAIL PENGAJUAN KIOS SATUAN
  // =========================

  async exportApplicationPdf(id: string, res: Response) {
    const application = await this.repo.findOne({
      where: {
        id,
      },

      relations: {
        user: {
          merchantProfile: true,
        },

        kiosk: true,

        category: true,
      },
    });

    if (!application) {
      throw new NotFoundException('Data pengajuan kios tidak ditemukan');
    }

    // =====================================
    // BUILD DATA PDF
    // =====================================
    const pdfBuffer = await this.pdfService.generateKioskApplicationDetailPdf({
      // APPLICATION
      applicationId: application.applicationCode ?? '-',

      status: application.status,

      submittedAt: application.submittedAt,

      approvedAt: application.approvedAt,

      rejectedAt: application.rejectedAt,

      rejectionReason: application.rejectionReason ?? undefined,

      // USER
      userId: application.user?.userCode ?? undefined,

      name: application.user?.name ?? undefined,

      email: application.user?.email ?? undefined,

      phone: application.user?.phone ?? undefined,

      // MERCHANT
      merchantId: application.user?.merchantProfile?.merchantCode ?? undefined,

      nik: application.user?.merchantProfile?.nik ?? undefined,

      nib: application.user?.merchantProfile?.nibNumber ?? undefined,

      birthPlace: application.user?.merchantProfile?.birthPlace ?? undefined,

      birthDate: application.user?.merchantProfile?.birthDate ?? undefined,

      address: application.user?.merchantProfile?.address ?? undefined,

      // USAHA
      businessName: application.businessName ?? undefined,

      businessDescription: application.businessDescription ?? undefined,

      products: application.products ?? undefined,

      openHour: application.openHour ?? undefined,

      closeHour: application.closeHour ?? undefined,

      facebook: application.facebook ?? undefined,

      instagram: application.instagram ?? undefined,

      tiktok: application.tiktok ?? undefined,

      // KIOS
      kioskCode: application.kiosk?.code ?? undefined,

      kioskName: application.kiosk?.displayName ?? undefined,

      categoryName: application.category?.name ?? undefined,
    });

    // =====================================
    // DOWNLOAD RESPONSE
    // =====================================

    const now = new Date();

    const filename = `kiosk-application-${
      application.id
    }-${now.toISOString().split('T')[0]}.pdf`;

    res.set({
      'Content-Type': 'application/pdf',

      'Content-Disposition': `attachment; filename="${filename}"`,

      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  // ====================
  // GET HISTORY PENGAJUAN (MERCHANT)
  // ====================
  async getByUser(userId: string) {
    const data = await this.repo.find({
      where: {
        user: { id: userId },
      },
      relations: {
        kiosk: {
          zone: true,
        },

        category: true,

        productPhotos: true,
      },
      order: {
        created_at: 'DESC',
      },
    });

    // 🔥 mapping clean response
    return data.map((item) => ({
      id: item.id,
      businessName: item.businessName,
      status: item.status,
      createdAt: item.created_at,
      kiosk: {
        name: item.kiosk?.displayName,
        zone: item.kiosk?.zone?.name,
      },
    }));
  }

  // ====================
  // GET DETAIL HISTORY PENGAJUAN BERDASARKAN ID (MERCHANT)
  // ====================
  async getDetailByUser(id: string, userId: string) {
    const app = await this.repo.findOne({
      where: {
        id,
        user: { id: userId },
      },
      relations: {
        user: {
          merchantProfile: true,
        },

        kiosk: {
          zone: true,
        },

        category: true,

        productPhotos: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Application not found');
    }

    return {
      id: app.id,
      status: app.status,
      businessName: app.businessName,
      description: app.businessDescription,
      createdAt: app.created_at,
      approvedAt: app.approvedAt,
      rejectedAt: app.rejectedAt,

      kiosk: {
        id: app.kiosk?.id,
        code: app.kiosk?.code,
        sequence: app.kiosk?.sequence,
        name: app.kiosk?.displayName,
        status: app.kiosk?.status,
        zone: app.kiosk?.zone?.name,
      },

      category: app.category?.name,

      productPhotos: app.productPhotos
        ?.sort((a, b) => a.order - b.order)
        .map((p) => ({
          id: p.id,
          filePath: p.filePath,
          caption: p.caption,
          order: p.order,
        })),
    };
  }
}
