import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';

import { PropertyApplication } from '../entities/property-application.entity';
import { Property } from '../../property/entities/property.entity';
import { Zone } from '../../property/entities/zone.entity';
import { Location } from '../../property/entities/location.entity';
import { PropertyPhoto } from '../../property/entities/property-photo.entity';

import { PropertyApplicationStatus } from 'src/common/enums/property/property-application-status.enum';
import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { PropertyAvailabilityEnum } from 'src/common/enums/property/property-availability.enum';
import { PropertyTypeEnum } from 'src/common/enums/property/property-type.enum';

import { UpdatePropertyApplicationDto } from '../dto/application/update-property-application.dto';
import { RejectPropertyApplicationDto } from '../dto/application/reject-property-application.dto';
import { AssignPropertyVerificationDto } from '../dto/application/assign-property-verification.dto';

import { FileUploadService } from 'src/common/services/file-upload.service';
import { MailService } from 'src/common/services/mail.service';
import { PdfService } from 'src/common/services/pdf.service';

import type { Response } from 'express';
import * as ExcelJS from 'exceljs';

@Injectable()
export class PropertyApplicationService {
  constructor(
    @InjectRepository(PropertyApplication, 'property')
    private readonly appRepo: Repository<PropertyApplication>,

    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,

    @InjectRepository(Zone, 'property')
    private readonly zoneRepo: Repository<Zone>,

    @InjectRepository(Location, 'property')
    private readonly locationRepo: Repository<Location>,

    @InjectRepository(PropertyPhoto, 'property')
    private readonly photoRepo: Repository<PropertyPhoto>,

    private readonly fileUploadService: FileUploadService,

    private readonly mailService: MailService,
    private readonly pdfService: PdfService,
  ) {}

  // =========================================================
  // OWNER → DRAFT
  // =========================================================
  async getOrCreateDraft(userId: string) {
    let draft = await this.appRepo.findOne({
      where: { userId, status: PropertyApplicationStatus.DRAFT },
      relations: { property: true },
    });

    if (!draft) {
      draft = this.appRepo.create({
        userId,
        status: PropertyApplicationStatus.DRAFT,
      });
      draft = await this.appRepo.save(draft);
    }

    return draft;
  }

  private async findOwned(userId: string, id: string) {
    const app = await this.appRepo.findOne({
      where: { id, userId },
      relations: { property: true },
    });
    if (!app) throw new NotFoundException('Pengajuan tidak ditemukan');
    return app;
  }

  async updateDraft(
    userId: string,
    id: string,
    dto: UpdatePropertyApplicationDto,
  ) {
    const app = await this.findOwned(userId, id);

    if (app.status !== PropertyApplicationStatus.DRAFT) {
      throw new BadRequestException(
        'Pengajuan sudah dikirim, tidak dapat diubah',
      );
    }

    if (dto.propertyType !== undefined) app.propertyType = dto.propertyType;
    if (dto.title !== undefined) app.title = dto.title;
    if (dto.address !== undefined) app.address = dto.address;
    if (dto.latitude !== undefined) app.latitude = dto.latitude;
    if (dto.longitude !== undefined) app.longitude = dto.longitude;
    if (dto.description !== undefined) app.description = dto.description;
    if (dto.rentalPrice !== undefined) app.rentalPrice = dto.rentalPrice;
    if (dto.facilities !== undefined) app.facilities = dto.facilities;

    return this.appRepo.save(app);
  }

  // =========================================================
  // OWNER → FOTO
  // =========================================================
  async uploadPhoto(userId: string, id: string, file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('File foto wajib diupload');

    const app = await this.findOwned(userId, id);
    if (app.status !== PropertyApplicationStatus.DRAFT) {
      throw new BadRequestException('Pengajuan sudah dikirim');
    }

    const path = this.fileUploadService.saveFile(
      file,
      'property-application/photos',
    );

    app.photos = [...(app.photos ?? []), path];
    await this.appRepo.save(app);

    return { message: 'Foto berhasil diupload', photos: app.photos };
  }

  async removePhoto(userId: string, id: string, filename: string) {
    const app = await this.findOwned(userId, id);
    app.photos = (app.photos ?? []).filter((p) => !p.endsWith(filename));
    await this.appRepo.save(app);
    return { message: 'Foto dihapus', photos: app.photos };
  }

  // =========================================================
  // OWNER → SUBMIT (APPLY)
  // =========================================================
  private async generateCode() {
    const last = await this.appRepo.findOne({
      where: { applicationCode: Not(IsNull()) },
      order: { applicationCode: 'DESC' },
    });

    let next = 1;
    if (last?.applicationCode) {
      next = parseInt(last.applicationCode.replace('PROP-', ''), 10) + 1;
    }

    return `PROP-${String(next).padStart(6, '0')}`;
  }

  async apply(userId: string, id: string) {
    const app = await this.findOwned(userId, id);

    if (app.status !== PropertyApplicationStatus.DRAFT) {
      throw new BadRequestException('Pengajuan sudah dikirim');
    }

    if (!app.propertyType) {
      throw new BadRequestException('Tipe property wajib dipilih');
    }

    if (!app.title?.trim()) {
      throw new BadRequestException('Judul listing wajib diisi');
    }

    if (!app.address?.trim()) {
      throw new BadRequestException('Alamat lengkap wajib diisi');
    }

    app.status = PropertyApplicationStatus.PENDING;
    app.submittedAt = new Date();
    if (!app.applicationCode) {
      app.applicationCode = await this.generateCode();
    }

    await this.appRepo.save(app);

    return { message: 'Pengajuan berhasil dikirim, menunggu verifikasi admin' };
  }

  // =========================================================
  // OWNER → HISTORY & MY PROPERTIES
  // =========================================================
  async getHistory(userId: string) {
    return this.appRepo.find({
      where: { userId },
      relations: { property: true },
      order: { created_at: 'DESC' },
    });
  }

  async getMy(userId: string) {
    return this.appRepo.find({
      where: { userId, status: PropertyApplicationStatus.APPROVED },
      relations: { property: true },
      order: { approvedAt: 'DESC' },
    });
  }

  async getMyDetail(userId: string, id: string) {
    return this.findOwned(userId, id);
  }

  // =========================================================
  // ADMIN
  // =========================================================
  async getApplications(status?: PropertyApplicationStatus) {
    return this.appRepo.find({
      where: { status: status ?? PropertyApplicationStatus.PENDING },
      relations: { user: true, property: true },
      order: { created_at: 'DESC' },
    });
  }

  async getApplicationDetail(id: string) {
    const app = await this.appRepo.findOne({
      where: { id },
      relations: { user: true, property: true },
    });
    if (!app) throw new NotFoundException('Pengajuan tidak ditemukan');
    return app;
  }

  // =========================================================
  // ADMIN → RIWAYAT VERIFIKASI PROPERTY (APPROVED + REJECTED)
  // filter: status, pencarian, rentang tanggal keputusan
  // =========================================================
  private buildHistoryQuery(
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const qb = this.appRepo
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.user', 'user')
      .where('app.status IN (:...sts)', {
        sts: [
          PropertyApplicationStatus.APPROVED,
          PropertyApplicationStatus.REJECTED,
        ],
      });

    if (
      status === PropertyApplicationStatus.APPROVED ||
      status === PropertyApplicationStatus.REJECTED
    ) {
      qb.andWhere('app.status = :one', { one: status });
    }

    if (search?.trim()) {
      qb.andWhere(
        `(
          LOWER(app.title) LIKE LOWER(:s)
          OR LOWER(app.applicationCode) LIKE LOWER(:s)
          OR LOWER(app.address) LIKE LOWER(:s)
          OR LOWER(user.name) LIKE LOWER(:s)
          OR LOWER(user.email) LIKE LOWER(:s)
        )`,
        { s: `%${search}%` },
      );
    }

    // Tanggal keputusan = approvedAt (disetujui) / rejectedAt (ditolak)
    if (startDate) {
      qb.andWhere('COALESCE(app.approvedAt, app.rejectedAt) >= :sd', {
        sd: new Date(startDate),
      });
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      qb.andWhere('COALESCE(app.approvedAt, app.rejectedAt) <= :ed', { ed: e });
    }

    qb.orderBy('app.created_at', 'DESC');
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
    const sheet = workbook.addWorksheet('Riwayat Verifikasi Property');

    sheet.columns = [
      { header: 'Kode', key: 'code', width: 18 },
      { header: 'Judul', key: 'title', width: 28 },
      { header: 'Tipe', key: 'type', width: 16 },
      { header: 'Harga Sewa', key: 'price', width: 18 },
      { header: 'Owner', key: 'owner', width: 22 },
      { header: 'Email Owner', key: 'email', width: 30 },
      { header: 'Alamat', key: 'address', width: 35 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Tanggal Keputusan', key: 'decidedAt', width: 18 },
      { header: 'Alasan Penolakan', key: 'reason', width: 35 },
      { header: 'Tanggal Export', key: 'exportDate', width: 18 },
    ];
    sheet.getRow(1).font = { bold: true };

    rows.forEach((a) => {
      const approved = a.status === PropertyApplicationStatus.APPROVED;
      sheet.addRow({
        code: a.applicationCode ?? '-',
        title: a.title ?? '-',
        type: a.propertyType ?? '-',
        price: a.rentalPrice ?? '-',
        owner: a.user?.name ?? '-',
        email: a.user?.email ?? '-',
        address: a.address ?? '-',
        status: approved ? 'DISETUJUI' : 'DITOLAK',
        decidedAt: fmt(approved ? a.approvedAt : a.rejectedAt),
        reason: approved ? '-' : (a.rejectionReason ?? '-'),
        exportDate: now.toLocaleDateString('id-ID'),
      });
    });

    return workbook;
  }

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

    const data = rows.map((a) => {
      const approved = a.status === PropertyApplicationStatus.APPROVED;
      return {
        applicationCode: a.applicationCode ?? null,
        title: a.title ?? null,
        propertyType: a.propertyType ?? null,
        rentalPrice: a.rentalPrice ?? null,
        ownerName: a.user?.name ?? null,
        status: a.status,
        decidedAt: approved ? (a.approvedAt ?? null) : (a.rejectedAt ?? null),
        rejectionReason: a.rejectionReason ?? null,
      };
    });

    return this.pdfService.generatePropertyVerificationHistoryReport(data, {
      status,
      search,
      startDate,
      endDate,
    });
  }

  async exportHistoryPdfResponse(
    res: Response,
    status?: string,
    search?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const buffer = await this.exportHistoryPdf(
      status,
      search,
      startDate,
      endDate,
    );
    const date = new Date().toISOString().split('T')[0];
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="riwayat-verifikasi-property-${date}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  // =========================================================
  // ADMIN → VERIFIKASI PROPERTY (pemetaan zona + polygon + pannellum)
  // =========================================================

  // Deteksi otomatis lokasi & zona yang memuat titik koordinat owner.
  // Jika titik tidak berada di lokasi/zona manapun → kembalikan null (tampil "-").
  private async detectArea(lng?: number | null, lat?: number | null) {
    if (lng === undefined || lng === null || lat === undefined || lat === null) {
      return { location: null, zone: null };
    }

    const location = await this.locationRepo.query(
      `SELECT id, name FROM locations
       WHERE ST_Contains(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
       LIMIT 1`,
      [lng, lat],
    );

    const zone = await this.zoneRepo.query(
      `SELECT z.id, z.name, z.code, z."locationId"
       FROM zones z
       WHERE ST_Contains(z.geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
       LIMIT 1`,
      [lng, lat],
    );

    return {
      location: location[0] ?? null,
      zone: zone[0] ?? null,
    };
  }

  async detectAreaForApplication(id: string) {
    const app = await this.getApplicationDetail(id);
    return this.detectArea(app.longitude, app.latitude);
  }

  // Ambil property hasil pemetaan (geometry sebagai GeoJSON + zona/lokasi + pannellum).
  private async getLinkedProperty(propertyId: string) {
    const property = await this.propertyRepo.findOne({
      where: { id: propertyId },
      relations: { zone: { location: true }, pannellums: true },
    });
    if (!property) return null;

    const geo = await this.propertyRepo.query(
      `SELECT ST_AsGeoJSON(geometry)::json AS geometry FROM properties WHERE id = $1`,
      [propertyId],
    );

    const pannellums = [...(property.pannellums ?? [])].sort(
      (a, b) => a.order - b.order,
    );

    return {
      id: property.id,
      code: property.code ?? null,
      sequence: property.sequence ?? null,
      displayName: property.displayName ?? null,
      status: property.status,
      availability: property.availability,
      propertyType: property.propertyType,
      rentalCategories: property.rentalCategories ?? [],
      geometry: geo[0]?.geometry ?? null,
      zone: property.zone
        ? { id: property.zone.id, name: property.zone.name, code: property.zone.code }
        : null,
      location: property.zone?.location
        ? { id: property.zone.location.id, name: property.zone.location.name }
        : null,
      pannellums,
    };
  }

  // Detail lengkap untuk halaman verifikasi admin.
  async getVerificationDetail(id: string) {
    const app = await this.getApplicationDetail(id);

    const property = app.propertyId
      ? await this.getLinkedProperty(app.propertyId)
      : null;

    const detected = await this.detectArea(app.longitude, app.latitude);

    return {
      id: app.id,
      applicationCode: app.applicationCode,
      status: app.status,
      propertyType: app.propertyType,
      title: app.title,
      address: app.address,
      latitude: app.latitude,
      longitude: app.longitude,
      description: app.description,
      rentalPrice: app.rentalPrice,
      facilities: app.facilities,
      photos: app.photos,
      rejectionReason: app.rejectionReason,
      submittedAt: app.submittedAt,
      approvedAt: app.approvedAt,
      rejectedAt: app.rejectedAt,
      created_at: app.created_at,
      user: app.user
        ? {
            id: app.user.id,
            name: app.user.name,
            email: app.user.email,
            phone: app.user.phone,
          }
        : null,
      propertyId: app.propertyId ?? null,
      property,
      detectedLocation: detected.location,
      detectedZone: detected.zone,
    };
  }

  // Buat (atau ambil) Property yang tertaut ke pengajuan. Zona & geometry boleh kosong.
  private async ensureProperty(app: PropertyApplication): Promise<Property> {
    if (app.propertyId) {
      const existing = await this.propertyRepo.findOne({
        where: { id: app.propertyId },
        relations: { zone: true },
      });
      if (existing) return existing;
    }

    const property = this.propertyRepo.create({
      status: PropertyStatusEnum.PENDING,
      availability: PropertyAvailabilityEnum.INACTIVE,
      propertyType: app.propertyType ?? PropertyTypeEnum.OTHER,
      title: app.title ?? undefined,
      displayName: app.title ?? undefined,
      ownerId: app.userId,
      latitude: app.latitude,
      longitude: app.longitude,
      address: app.address,
      description: app.description,
      rentalPrice: app.rentalPrice,
      facilities: app.facilities,
      photos: app.photos ?? undefined,
      rentalCategories: [],
    });

    const saved = await this.propertyRepo.save(property);

    app.propertyId = saved.id;
    await this.appRepo.save(app);

    return saved;
  }

  private async assertValidPolygon(geoJson: any) {
    const r = await this.propertyRepo.query(
      `SELECT ST_IsValid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)) AS valid`,
      [JSON.stringify(geoJson)],
    );
    if (!r[0]?.valid) throw new BadRequestException('Polygon tidak valid');
  }

  private async assertInsideZone(geoJson: any, zoneId: string) {
    const r = await this.propertyRepo.query(
      `SELECT ST_Within(
         ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
         z.geom
       ) AS within
       FROM zones z WHERE z.id = $2`,
      [JSON.stringify(geoJson), zoneId],
    );
    if (!r[0]?.within) {
      throw new BadRequestException('Polygon harus berada di dalam zona');
    }
  }

  private async assertNoOverlap(
    geoJson: any,
    zoneId: string,
    propertyId: string,
  ) {
    const r = await this.propertyRepo.query(
      `SELECT COUNT(*) AS count
       FROM properties k
       WHERE k.zone_id = $1
         AND k.id != $2
         AND k.geometry IS NOT NULL
         AND ST_Intersects(
           k.geometry,
           ST_SetSRID(ST_GeomFromGeoJSON($3), 4326)
         )`,
      [zoneId, propertyId, JSON.stringify(geoJson)],
    );
    if (parseInt(r[0].count, 10) > 0) {
      throw new BadRequestException('Polygon overlap dengan property lain');
    }
  }

  // Admin memetakan zona + menggambar polygon. Semua opsional.
  async assignVerification(id: string, dto: AssignPropertyVerificationDto) {
    const app = await this.getApplicationDetail(id);

    if (app.status !== PropertyApplicationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    const property = await this.ensureProperty(app);

    // ===== Resolusi zona target =====
    // undefined = tidak diubah, null = dilepas, string = zona baru
    let zoneId: string | null | undefined = undefined;
    if (dto.zoneId !== undefined) {
      if (dto.zoneId) {
        const zone = await this.zoneRepo.findOne({ where: { id: dto.zoneId } });
        if (!zone) throw new NotFoundException('Zona tidak ditemukan');
        zoneId = dto.zoneId;
      } else {
        zoneId = null;
      }
    }
    const effectiveZoneId =
      zoneId !== undefined ? zoneId : property.zone?.id ?? null;

    // ===== Geometry =====
    let geometryChange: 'set' | 'clear' | 'none' = 'none';
    let geoJsonStr: string | null = null;
    if (dto.coordinates !== undefined) {
      if (Array.isArray(dto.coordinates) && dto.coordinates.length >= 3) {
        const coords = [...dto.coordinates];
        const first = coords[0];
        const last = coords[coords.length - 1];
        if (first[0] !== last[0] || first[1] !== last[1]) {
          coords.push(first);
        }
        const geoJson = { type: 'Polygon', coordinates: [coords] };

        await this.assertValidPolygon(geoJson);
        if (effectiveZoneId) {
          await this.assertInsideZone(geoJson, effectiveZoneId);
          await this.assertNoOverlap(geoJson, effectiveZoneId, property.id);
        }

        geoJsonStr = JSON.stringify(geoJson);
        geometryChange = 'set';
      } else {
        geometryChange = 'clear';
      }
    }

    // ===== Sequence & code (hanya bila ada zona) =====
    let seqCode: { sequence: number; code: string } | null = null;
    const zoneChanged = zoneId !== undefined && zoneId !== property.zone?.id;
    if (effectiveZoneId && (zoneChanged || !property.sequence)) {
      const zone = await this.zoneRepo.findOne({
        where: { id: effectiveZoneId },
      });
      const lastProp = await this.propertyRepo.findOne({
        where: { zone: { id: effectiveZoneId } },
        order: { sequence: 'DESC' },
      });
      const next = (lastProp?.sequence ?? 0) + 1;
      seqCode = {
        sequence: next,
        code: `${(zone as any)?.code ?? 'Z'}${next}`,
      };
    }

    // ===== Bangun UPDATE dinamis =====
    const sets: string[] = [];
    const params: any[] = [];
    let i = 1;

    if (dto.displayName !== undefined) {
      sets.push(`"displayName" = $${i++}`);
      params.push(dto.displayName || null);
    }
    if (zoneId !== undefined) {
      sets.push(`zone_id = $${i++}`);
      params.push(zoneId);
    }
    if (seqCode) {
      sets.push(`sequence = $${i++}`);
      params.push(seqCode.sequence);
      sets.push(`code = $${i++}`);
      params.push(seqCode.code);
    } else if (zoneId === null) {
      sets.push(`sequence = NULL`);
      sets.push(`code = NULL`);
    }
    if (geometryChange === 'set') {
      sets.push(`geometry = ST_SetSRID(ST_GeomFromGeoJSON($${i++}), 4326)`);
      params.push(geoJsonStr);
    } else if (geometryChange === 'clear') {
      sets.push(`geometry = NULL`);
    }

    if (sets.length) {
      params.push(property.id);
      await this.propertyRepo.query(
        `UPDATE properties SET ${sets.join(', ')} WHERE id = $${i}`,
        params,
      );
    }

    return this.getVerificationDetail(id);
  }

  // Tombol "Terverifikasi": publikasikan property + salin data owner.
  async verify(id: string) {
    const app = await this.getApplicationDetail(id);

    if (app.status !== PropertyApplicationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    const property = await this.ensureProperty(app);

    await this.propertyRepo.query(
      `UPDATE properties SET
         status = $1,
         availability = $2,
         "propertyType" = $3,
         title = $4,
         "displayName" = COALESCE("displayName", $5),
         address = $6,
         latitude = $7,
         longitude = $8,
         description = $9,
         "rentalPrice" = $10,
         facilities = $11,
         photos = $12,
         owner_id = $13
       WHERE id = $14`,
      [
        PropertyStatusEnum.APPROVED,
        PropertyAvailabilityEnum.AVAILABLE,
        app.propertyType ?? PropertyTypeEnum.OTHER,
        app.title ?? null,
        app.title ?? null,
        app.address ?? null,
        app.latitude ?? null,
        app.longitude ?? null,
        app.description ?? null,
        app.rentalPrice ?? null,
        app.facilities ?? null,
        app.photos ?? null,
        app.userId,
        property.id,
      ],
    );

    // Seed galeri foto property (PropertyPhoto) dari foto pengajuan owner — sekali.
    const existingPhotos = await this.photoRepo.count({
      where: { property: { id: property.id } },
    });
    if (existingPhotos === 0 && app.photos?.length) {
      const rows = app.photos.map((fp, idx) =>
        this.photoRepo.create({
          property: { id: property.id } as Property,
          filePath: fp,
          caption: '',
          order: idx,
        }),
      );
      await this.photoRepo.save(rows);
    }

    app.status = PropertyApplicationStatus.APPROVED;
    app.approvedAt = new Date();
    app.rejectionReason = null as unknown as string;
    await this.appRepo.save(app);

    if (app.user?.email) {
      await this.mailService.sendPropertyApplicationApproved(
        app.user.email,
        app.user.name,
        app.title ?? '-',
        {
          applicationCode: app.applicationCode,
          propertyType: app.propertyType,
          address: app.address,
          rentalPrice: app.rentalPrice,
        },
      );
    }

    return { message: 'Property berhasil diverifikasi dan dipublikasikan' };
  }

  async approve(id: string) {
    const app = await this.getApplicationDetail(id);

    if (app.status !== PropertyApplicationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    app.status = PropertyApplicationStatus.APPROVED;
    app.approvedAt = new Date();
    app.rejectionReason = null as unknown as string;
    await this.appRepo.save(app);

    if (app.user?.email) {
      await this.mailService.sendPropertyApplicationApproved(
        app.user.email,
        app.user.name,
        app.title ?? '-',
        {
          applicationCode: app.applicationCode,
          propertyType: app.propertyType,
          address: app.address,
          rentalPrice: app.rentalPrice,
        },
      );
    }

    return { message: 'Pengajuan property disetujui' };
  }

  async reject(id: string, dto: RejectPropertyApplicationDto) {
    const app = await this.getApplicationDetail(id);

    if (app.status !== PropertyApplicationStatus.PENDING) {
      throw new BadRequestException('Pengajuan tidak dalam status pending');
    }

    const reason = dto.reason.trim();
    app.status = PropertyApplicationStatus.REJECTED;
    app.rejectionReason = reason;
    app.rejectedAt = new Date();
    await this.appRepo.save(app);

    if (app.user?.email) {
      await this.mailService.sendPropertyApplicationRejected(
        app.user.email,
        app.user.name,
        app.title ?? '-',
        reason,
        {
          applicationCode: app.applicationCode,
          propertyType: app.propertyType,
          address: app.address,
          rentalPrice: app.rentalPrice,
        },
      );
    }

    return { message: 'Pengajuan property ditolak' };
  }

  // =========================================================
  // EXPORT DETAIL PDF
  // =========================================================
  async exportDetailPdfResponse(res: Response, id: string) {
    const detail = await this.getVerificationDetail(id);
    const buffer = await this.pdfService.generatePropertyVerificationDetailReport(detail);

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="verifikasi-property-${detail.applicationCode || id}.pdf"`,
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }
}
