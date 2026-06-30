import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import { MerchantProfile } from '../entities/merchant-profile.entity';
import { User } from 'src/modules/merchant/auth/entities/user.entity';

import { ApplyMerchantDto } from '../dto/apply-merchant.dto';
import { RejectMerchantDto } from '../dto/reject-merchant.dto';

import { MerchantVerificationStatus } from 'src/common/enums/merchant/merchant-verification-status';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { FileUploadService } from 'src/common/services/file-upload.service';
import { PdfService } from 'src/common/services/pdf.service';
import { MailService } from 'src/common/services/mail.service';
import { MerchantAccessStatusEnum } from 'src/common/enums/merchant/merchant-access-status.enum';
import * as ExcelJS from 'exceljs';
import { Response } from 'express';

import {
  KioskApplication,
  KioskApplicationStatus,
} from '../entities/kiosk-application.entity';

import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

@Injectable()
export class MerchantProfileService {
  constructor(
    @InjectRepository(MerchantProfile)
    private readonly merchantProfileRepo: Repository<MerchantProfile>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(KioskApplication)
    private readonly kioskApplicationRepo: Repository<KioskApplication>,

    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,

    private readonly fileUploadService: FileUploadService,

    private readonly pdfService: PdfService,

    private readonly mailService: MailService,
  ) {}

  // =========================================================
  // PUBLIC → APPLY MERCHANT
  // =========================================================
  async applyMerchant(userId: string, dto: ApplyMerchantDto) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: { merchantProfile: true },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    // =========================================================
    // SUDAH MERCHANT
    // =========================================================

    if (user.roles.includes(RoleEnum.MERCHANT)) {
      throw new BadRequestException('User sudah menjadi merchant');
    }

    // =========================================================
    // VALIDASI FILE
    // =========================================================

    if (!dto.ktpFile) {
      throw new BadRequestException('File KTP wajib diupload');
    }

    if (!dto.nibFile) {
      throw new BadRequestException('File NIB wajib diupload');
    }

    // =========================================================
    // VALIDASI NIK
    // =========================================================

    if (!/^\d{16}$/.test(dto.nik)) {
      throw new BadRequestException('NIK harus terdiri dari 16 digit angka');
    }

    // =========================================================
    // VALIDASI NIB
    // =========================================================

    if (dto.nibNumber.trim().length < 8) {
      throw new BadRequestException('NIB tidak valid');
    }

    // =========================================================
    // CEK DUPLIKAT NIK
    // =========================================================

    const existingNik = await this.merchantProfileRepo.findOne({
      where: {
        nik: dto.nik,
      },
    });

    if (existingNik && existingNik.userId !== userId) {
      throw new BadRequestException('NIK sudah digunakan');
    }

    // =========================================================
    // CEK DUPLIKAT NIB
    // =========================================================

    const existingNib = await this.merchantProfileRepo.findOne({
      where: {
        nibNumber: dto.nibNumber,
      },
    });

    if (existingNib && existingNib.userId !== userId) {
      throw new BadRequestException('NIB sudah digunakan');
    }

    // =========================================================
    // CEK EXISTING PROFILE
    // =========================================================

    const existing = await this.merchantProfileRepo.findOne({
      where: { userId },
    });

    // =========================================================
    // CEK MASIH PENDING
    // =========================================================

    if (
      existing &&
      existing.verificationStatus === MerchantVerificationStatus.PENDING
    ) {
      throw new BadRequestException('Pengajuan masih diproses admin');
    }

    // =========================================================
    // UPDATE EXISTING PROFILE
    // =========================================================

    if (existing) {
      existing.nik = dto.nik;

      existing.birthPlace = dto.birthPlace;

      existing.birthDate = dto.birthDate;

      existing.address = dto.address;

      existing.nibNumber = dto.nibNumber;

      existing.ktpFile = dto.ktpFile;

      existing.nibFile = dto.nibFile;

      // =====================================================
      // RESET STATUS
      // =====================================================

      existing.verificationStatus = MerchantVerificationStatus.PENDING;

      existing.submittedAt = new Date();

      existing.approvedAt = null;

      existing.rejectedAt = null;

      existing.rejectionReason = null;

      return this.merchantProfileRepo.save(existing);
    }

    // =========================================================
    // CREATE NEW PROFILE
    // =========================================================

    const profile = this.merchantProfileRepo.create({
      userId,

      nik: dto.nik,

      birthPlace: dto.birthPlace,

      birthDate: dto.birthDate,

      address: dto.address,

      nibNumber: dto.nibNumber,

      ktpFile: dto.ktpFile,

      nibFile: dto.nibFile,

      verificationStatus: MerchantVerificationStatus.PENDING,

      submittedAt: new Date(),
    });

    return this.merchantProfileRepo.save(profile);
  }

  // =========================================================
  // PUBLIC → GET MY PROFILE
  // =========================================================
  async getMyProfile(userId: string) {
    const profile = await this.merchantProfileRepo.findOne({
      where: { userId },
      relations: { user: true },
    });

    return profile;
  }

  // =========================================================
  // ADMIN → GET PENDING MERCHANTS
  // =========================================================
  async getPendingMerchants() {
    return this.merchantProfileRepo.find({
      where: {
        verificationStatus: MerchantVerificationStatus.PENDING,
      },
      relations: { user: true },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  // =========================================================
  // ADMIN → APPROVE MERCHANT
  // =========================================================

  private async generateMerchantCode(): Promise<string> {
    const lastMerchant = await this.merchantProfileRepo.findOne({
      where: {
        merchantCode: Not(IsNull()),
      },
      order: {
        createdAt: 'DESC',
      },
    });

    let nextNumber = 1;

    if (lastMerchant?.merchantCode) {
      nextNumber =
        parseInt(lastMerchant.merchantCode.replace('MRC-', ''), 10) + 1;
    }

    return `MRC-${String(nextNumber).padStart(6, '0')}`;
  }
  async approveMerchant(id: string) {
    const profile = await this.merchantProfileRepo.findOne({
      where: { id },
      relations: { user: true },
    });

    if (!profile) {
      throw new NotFoundException('Merchant profile tidak ditemukan');
    }

    // =========================================================
    // VALIDASI STATUS
    // =========================================================

    if (profile.verificationStatus !== MerchantVerificationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    // =========================================================
    // VALIDASI DATA
    // =========================================================

    if (!profile.nik) {
      throw new BadRequestException('NIK wajib diisi');
    }

    if (!profile.address) {
      throw new BadRequestException('Alamat wajib diisi');
    }

    if (!profile.ktpFile) {
      throw new BadRequestException('File KTP wajib tersedia');
    }

    if (!profile.nibFile) {
      throw new BadRequestException('File NIB wajib tersedia');
    }

    // =========================================================
    // GENERATE MERCHANT CODE
    // =========================================================

    if (!profile.merchantCode) {
      profile.merchantCode = await this.generateMerchantCode();
    }

    // =========================================================
    // UPDATE PROFILE
    // =========================================================

    profile.verificationStatus = MerchantVerificationStatus.APPROVED;

    profile.approvedAt = new Date();

    profile.rejectedAt = null;

    profile.rejectionReason = null;

    await this.merchantProfileRepo.save(profile);

    // =========================================================
    // ADD MERCHANT ROLE
    // =========================================================

    const user = profile.user;

    if (!user.roles.includes(RoleEnum.MERCHANT)) {
      user.roles.push(RoleEnum.MERCHANT);

      await this.userRepo.save(user);
    }

    // =========================================================
    // DOCUMENT NUMBER
    // =========================================================

    const documentNumber = `MERCHANT-${Date.now()}`;

    // =========================================================
    // GENERATE PDF
    // =========================================================

    const pdfBuffer = await this.pdfService.generateMerchantVerificationPDF({
      documentNumber,

      name: user.name || '-',

      email: user.email || '-',

      nik: profile.nik || '-',

      nib: profile.nibNumber || '-',

      address: profile.address || '-',

      approvedAt: profile.approvedAt,
    });

    // =========================================================
    // SEND EMAIL
    // =========================================================

    await this.mailService.sendMerchantVerificationApproved(
      user.email,
      user.name,
      pdfBuffer,
      documentNumber,
    );

    return {
      message: 'Merchant berhasil diapprove',
    };
  }

  // =========================================================
  // ADMIN → REJECT MERCHANT
  // =========================================================
  async rejectMerchant(id: string, dto: RejectMerchantDto) {
    const profile = await this.merchantProfileRepo.findOne({
      where: { id },

      relations: {
        user: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Merchant profile tidak ditemukan');
    }

    // =========================================================
    // VALIDASI STATUS
    // =========================================================

    if (profile.verificationStatus !== MerchantVerificationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    // =========================================================
    // VALIDASI ALASAN
    // =========================================================

    if (!dto.reason?.trim()) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }

    if (dto.reason.trim().length < 10) {
      throw new BadRequestException('Alasan penolakan terlalu pendek');
    }

    // =========================================================
    // UPDATE PROFILE
    // =========================================================

    profile.verificationStatus = MerchantVerificationStatus.REJECTED;

    profile.rejectedAt = new Date();

    profile.rejectionReason = dto.reason.trim();

    profile.approvedAt = null;

    await this.merchantProfileRepo.save(profile);

    // =========================================================
    // EMAIL
    // =========================================================

    if (profile.user?.email) {
      await this.mailService.sendMerchantVerificationRejected(
        profile.user.email,
        profile.user.name,
        dto.reason.trim(),
      );
    }

    return {
      message: 'Merchant berhasil ditolak',
    };
  }

  // =========================================================
  // ADMIN → SUSPAND MERCHANT
  // =========================================================
  async suspendMerchant(id: string, reason: string) {
    const profile = await this.merchantProfileRepo.findOne({
      where: { id },
      relations: {
        user: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Merchant profile tidak ditemukan');
    }

    // Merchant harus sudah disetujui
    if (profile.verificationStatus !== MerchantVerificationStatus.APPROVED) {
      throw new BadRequestException('Merchant belum disetujui');
    }

    // Sudah disuspend
    if (profile.accessStatus === MerchantAccessStatusEnum.SUSPENDED) {
      throw new BadRequestException('Merchant sudah disuspend');
    }

    profile.accessStatus = MerchantAccessStatusEnum.SUSPENDED;

    profile.suspendedAt = new Date();

    profile.suspendReason = reason.trim();

    await this.merchantProfileRepo.save(profile);

    // =========================================================
    // EMAIL
    // =========================================================

    if (profile.user?.email) {
      await this.mailService.sendMerchantSuspended(
        profile.user.email,
        profile.user.name,
        reason.trim(),
      );
    }

    return {
      message: 'Merchant berhasil disuspend',
    };
  }

  // =========================================================
  // ADMIN → UNSUSPAND MERCHANT
  // =========================================================
  async unsuspendMerchant(id: string) {
    const profile = await this.merchantProfileRepo.findOne({
      where: { id },
      relations: {
        user: true,
      },
    });

    if (!profile) {
      throw new NotFoundException('Merchant profile tidak ditemukan');
    }

    if (profile.accessStatus !== MerchantAccessStatusEnum.SUSPENDED) {
      throw new BadRequestException('Merchant tidak sedang disuspend');
    }

    profile.accessStatus = MerchantAccessStatusEnum.ACTIVE;

    profile.suspendedAt = null;

    profile.suspendReason = null;

    await this.merchantProfileRepo.save(profile);

    // =========================================================
    // EMAIL
    // =========================================================

    if (profile.user?.email) {
      await this.mailService.sendMerchantUnsuspended(
        profile.user.email,
        profile.user.name,
      );
    }

    return {
      message: 'Suspend merchant berhasil dibuka',
    };
  }

  // =========================================================
  // ADMIN → MERCHANT MANAGEMENT LIST
  // =========================================================
  async getMerchantManagementList(
    search?: string,
    status?: MerchantAccessStatusEnum,
    page = 1,
    limit = 10,
  ) {
    const qb = this.merchantProfileRepo
      .createQueryBuilder('merchant')
      .leftJoinAndSelect('merchant.user', 'user')
      .where('merchant.verificationStatus = :verificationStatus', {
        verificationStatus: MerchantVerificationStatus.APPROVED,
      });

    // ============================================
    // FILTER STATUS
    // ============================================

    if (status) {
      qb.andWhere('merchant.accessStatus = :status', {
        status,
      });
    }

    // ============================================
    // SEARCH NAME / EMAIL
    // ============================================

    if (search?.trim()) {
      qb.andWhere(
        `
    (
      LOWER(user.name) LIKE LOWER(:search)
      OR LOWER(user.email) LIKE LOWER(:search)
      OR LOWER(merchant.merchantCode) LIKE LOWER(:search)
    )
    `,
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    qb.orderBy('merchant.approvedAt', 'DESC');

    // ============================================
    // TOTAL DATA
    // ============================================

    const total = await qb.getCount();

    // ============================================
    // PAGINATION
    // ============================================

    const merchants = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getMany();

    // ============================================
    // RESPONSE
    // ============================================
    return {
      data: merchants
        .filter((merchant) => merchant.user)
        .map((merchant) => ({
          id: merchant.id,

          merchantCode: merchant.merchantCode,

          userId: merchant.user!.id,

          name: merchant.user!.name,

          email: merchant.user!.email,

          phone: merchant.user!.phone,

          verificationStatus: merchant.verificationStatus,

          accessStatus: merchant.accessStatus,

          suspendedAt: merchant.suspendedAt,

          suspendReason: merchant.suspendReason,

          approvedAt: merchant.approvedAt,
        })),

      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================================
  // ADMIN → EXPORT MERCHANT MANAGEMENT EXCEL
  // =========================================================

  async exportMerchantManagementExcel(
    search?: string,
    status?: MerchantAccessStatusEnum,
  ) {
    const qb = this.merchantProfileRepo
      .createQueryBuilder('merchant')
      .innerJoinAndSelect('merchant.user', 'user')
      .where('merchant.verificationStatus = :verificationStatus', {
        verificationStatus: MerchantVerificationStatus.APPROVED,
      });

    // ============================================
    // FILTER STATUS
    // ============================================

    if (status) {
      qb.andWhere('merchant.accessStatus = :status', {
        status,
      });
    }

    // ============================================
    // SEARCH
    // ============================================

    if (search?.trim()) {
      qb.andWhere(
        `
      (
        LOWER(user.name) LIKE LOWER(:search)
        OR
        LOWER(user.email) LIKE LOWER(:search)
      )
      `,
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    qb.orderBy('merchant.approvedAt', 'DESC');

    const merchants = await qb.getMany();

    // ============================================
    // HELPER
    // ============================================

    const formatDate = (value?: Date | null) => {
      if (!value) return '-';

      return new Date(value).toLocaleDateString('id-ID');
    };

    const now = new Date();

    const exportDate = now.toLocaleDateString('id-ID');

    const exportTime = now.toLocaleTimeString('id-ID');

    // ============================================
    // EXCEL
    // ============================================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet('Merchant Management');

    sheet.columns = [
      {
        header: 'Merchant ID',
        key: 'merchantCode',
        width: 18,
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
        width: 18,
      },
      {
        header: 'Alamat',
        key: 'address',
        width: 50,
      },
      {
        header: 'Status Akses',
        key: 'accessStatus',
        width: 18,
      },
      {
        header: 'Alasan Suspend',
        key: 'suspendReason',
        width: 40,
      },
      {
        header: 'Tanggal Suspend',
        key: 'suspendedAt',
        width: 20,
      },
      {
        header: 'Jumlah Kios',
        key: 'totalKios',
        width: 15,
      },
      {
        header: 'Kode Kios',
        key: 'kioskCodes',
        width: 45,
      },
      {
        header: 'Nama Kios',
        key: 'kioskNames',
        width: 50,
      },
      {
        header: 'Tanggal Approve',
        key: 'approvedAt',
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

    // ============================================
    // DATA
    // ============================================

    for (const merchant of merchants) {
      const approvedApplications = await this.kioskApplicationRepo.find({
        where: {
          user: {
            id: merchant.user.id,
          },
          status: KioskApplicationStatus.APPROVED,
        },
        relations: {
          kiosk: true,
        },
      });

      const kiosks = approvedApplications
        .map((item) => item.kiosk)
        .filter((kiosk): kiosk is Kiosk => !!kiosk);

      const totalKios = kiosks.length;

      const kioskCodes = kiosks.map((kiosk) => kiosk.code).join(', ') || '-';

      const kioskNames =
        kiosks
          .map((kiosk) => kiosk.displayName?.trim() || kiosk.code)
          .join(', ') || '-';

      sheet.addRow({
        merchantCode: merchant.merchantCode ?? '-',
        name: merchant.user?.name ?? '-',

        email: merchant.user?.email ?? '-',

        phone: merchant.user?.phone ?? '-',

        nik: merchant.nik ?? '-',

        nib: merchant.nibNumber ?? '-',

        birthPlace: merchant.birthPlace ?? '-',

        birthDate: formatDate(merchant.birthDate),

        address: merchant.address ?? '-',

        accessStatus: merchant.accessStatus,

        suspendReason: merchant.suspendReason ?? '-',

        suspendedAt: formatDate(merchant.suspendedAt),

        totalKios,

        kioskCodes,

        kioskNames,

        approvedAt: formatDate(merchant.approvedAt),

        exportDate,

        exportTime,
      });
    }

    return workbook;
  }

  // =========================================================
  // ADMIN → EXPORT MERCHANT MANAGEMENT PDF PER SATU MERCHANT
  // =========================================================

  async exportMerchantPdf(id: string, res: Response) {
    const merchant = await this.merchantProfileRepo.findOne({
      where: {
        id,
      },
      relations: {
        user: true,
      },
    });

    if (!merchant) {
      throw new NotFoundException('Merchant tidak ditemukan');
    }

    // ============================================
    // APPROVED KIOSKS
    // ============================================

    const approvedApplications = await this.kioskApplicationRepo.find({
      where: {
        user: {
          id: merchant.user.id,
        },
        status: KioskApplicationStatus.APPROVED,
      },
      relations: {
        kiosk: true,
      },
    });

    const kiosks = approvedApplications
      .map((item) => item.kiosk)
      .filter((kiosk): kiosk is Kiosk => !!kiosk);

    // ============================================
    // PDF GENERATION
    // ============================================

    const pdfBuffer = await this.pdfService.generateMerchantManagementPdf({
      merchantCode: merchant.merchantCode ?? '-',

      name: merchant.user?.name ?? '-',

      email: merchant.user?.email ?? '-',

      phone: merchant.user?.phone ?? '-',

      nik: merchant.nik ?? '-',

      nib: merchant.nibNumber ?? '-',

      birthPlace: merchant.birthPlace ?? '-',

      birthDate: merchant.birthDate ?? null,

      address: merchant.address ?? '-',

      accessStatus: merchant.accessStatus,

      approvedAt: merchant.approvedAt ?? null,

      suspendedAt: merchant.suspendedAt ?? null,

      suspendReason: merchant.suspendReason ?? null,

      kiosks: kiosks.map((kiosk) => ({
        code: kiosk.code,

        name: kiosk.displayName?.trim() || kiosk.code,
      })),
    });

    // ============================================
    // RESPONSE DOWNLOAD
    // ============================================

    const fileName = `merchant-${
      merchant.user?.name?.replace(/\s+/g, '-')?.toLowerCase() || merchant.id
    }.pdf`;

    res.set({
      'Content-Type': 'application/pdf',

      'Content-Disposition': `attachment; filename="${fileName}"`,

      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  // =========================================================
  // ADMIN → EXPORT MERCHANT MANAGEMENT PDF SEKALIGUS
  // =========================================================

  async exportMerchantManagementPdf(
    res: Response,
    search?: string,
    status?: MerchantAccessStatusEnum,
  ) {
    const qb = this.merchantProfileRepo
      .createQueryBuilder('merchant')
      .leftJoinAndSelect('merchant.user', 'user')
      .where('merchant.verificationStatus = :verificationStatus', {
        verificationStatus: MerchantVerificationStatus.APPROVED,
      });

    // ============================================
    // FILTER STATUS
    // ============================================

    if (status) {
      qb.andWhere('merchant.accessStatus = :status', {
        status,
      });
    }

    // ============================================
    // SEARCH
    // ============================================

    if (search?.trim()) {
      qb.andWhere(
        `
      (
        LOWER(user.name) LIKE LOWER(:search)
        OR
        LOWER(user.email) LIKE LOWER(:search)
      )
      `,
        {
          search: `%${search.trim()}%`,
        },
      );
    }

    qb.orderBy('merchant.approvedAt', 'DESC');

    const merchants = await qb.getMany();

    // ============================================
    // BUILD REPORT DATA
    // ============================================

    const reportData = await Promise.all(
      merchants.map(async (merchant) => {
        const applications = await this.kioskApplicationRepo.find({
          where: {
            user: {
              id: merchant.userId,
            },

            status: KioskApplicationStatus.APPROVED,
          },

          relations: {
            kiosk: true,
          },
        });

        const kiosks = applications
          .map((app) => app.kiosk)
          .filter((kiosk): kiosk is Kiosk => !!kiosk);

        const kioskCodes = kiosks.map((kiosk) => kiosk.code).join(', ') || '-';

        const kioskNames =
          kiosks
            .map((kiosk) => kiosk.displayName?.trim() || kiosk.code)
            .join(', ') || '-';

        return {
          merchantCode: merchant.merchantCode ?? '-',

          name: merchant.user?.name ?? '-',

          email: merchant.user?.email ?? '-',

          phone: merchant.user?.phone ?? '-',

          nik: merchant.nik ?? '-',

          nib: merchant.nibNumber ?? '-',

          birthPlace: merchant.birthPlace ?? '-',

          birthDate: merchant.birthDate ?? null,

          address: merchant.address ?? '-',

          accessStatus: merchant.accessStatus,

          approvedAt: merchant.approvedAt ?? null,

          suspendedAt: merchant.suspendedAt ?? null,

          suspendReason: merchant.suspendReason ?? '-',

          kioskCount: kiosks.length,

          kioskCodes,

          kioskNames,
        };
      }),
    );

    // ============================================
    // GENERATE PDF
    // ============================================

    const pdfBuffer = await this.pdfService.generateMerchantManagementReport(
      reportData,
      {
        search,
        status,
      },
    );

    // ============================================
    // DOWNLOAD RESPONSE
    // ============================================

    const now = new Date();

    const filename = `merchant-management-report-${
      now.toISOString().split('T')[0]
    }.pdf`;

    res.set({
      'Content-Type': 'application/pdf',

      'Content-Disposition': `attachment; filename="${filename}"`,

      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }
}
