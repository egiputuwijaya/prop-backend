import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';

import { Location } from '../../property/entities/location.entity';
import { Zone } from '../../property/entities/zone.entity';
import { Property } from '../../property/entities/property.entity';
import { PropertyUser } from '../../auth/entities/property-user.entity';
import { PropertyApplication } from '../../property-owner/entities/property-application.entity';
import { PropertyOwner } from '../../property-owner/entities/property-owner.entity';
import { PropertyReview } from '../../review/entities/property-review.entity';
import { PropertyDeletionRequest } from '../../property-owner/entities/property-deletion-request.entity';

import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { PropertyApplicationStatus } from 'src/common/enums/property/property-application-status.enum';
import { PropertyOwnerVerificationStatus } from 'src/common/enums/property/property-owner-verification-status.enum';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

@Injectable()
export class PropertyDashboardService {
  constructor(
    @InjectRepository(Location, 'property')
    private readonly locationRepo: Repository<Location>,
    @InjectRepository(Zone, 'property')
    private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,
    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,
    @InjectRepository(PropertyApplication, 'property')
    private readonly appRepo: Repository<PropertyApplication>,
    @InjectRepository(PropertyOwner, 'property')
    private readonly ownerRepo: Repository<PropertyOwner>,
    @InjectRepository(PropertyReview, 'property')
    private readonly reviewRepo: Repository<PropertyReview>,
    @InjectRepository(PropertyDeletionRequest, 'property')
    private readonly deletionRepo: Repository<PropertyDeletionRequest>,
  ) {}

  // =========================================================
  // KARTU STATISTIK
  // =========================================================
  async getStats() {
    const [
      locations,
      zones,
      properties,
      users,
      ownerApplications,
      propertyApplications,
    ] = await Promise.all([
      this.locationRepo.count(),
      this.zoneRepo.count(),
      this.propertyRepo.count({
        where: { status: PropertyStatusEnum.APPROVED },
      }),
      this.userRepo
        .createQueryBuilder('u')
        .where('NOT (:admin = ANY(u.roles))', {
          admin: PropertyRoleEnum.ADMIN,
        })
        .getCount(),
      this.ownerRepo.count(),
      this.appRepo
        .createQueryBuilder('app')
        .where('app.status != :draft', {
          draft: PropertyApplicationStatus.DRAFT,
        })
        .getCount(),
    ]);

    return {
      locations,
      zones,
      properties,
      users,
      ownerApplications,
      propertyApplications,
    };
  }

  // =========================================================
  // TREN PENGAJUAN PROPERTY (per hari, 14 hari terakhir)
  // =========================================================
  async getApplicationTrend() {
    const raw = await this.appRepo
      .createQueryBuilder('app')
      .select("TO_CHAR(app.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'total')
      .where("app.created_at >= NOW() - INTERVAL '14 days'")
      .andWhere('app.status != :draft', {
        draft: PropertyApplicationStatus.DRAFT,
      })
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    const map = new Map<string, number>(
      raw.map((r) => [r.date, Number(r.total)]),
    );

    const result: { date: string; total: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({ date: key, total: map.get(key) ?? 0 });
    }
    return result;
  }

  // =========================================================
  // STATUS PENGAJUAN PROPERTY (distribusi)
  // =========================================================
  async getApplicationStatus() {
    const raw = await this.appRepo
      .createQueryBuilder('app')
      .select('app.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('app.status')
      .getRawMany();

    const counts: Record<string, number> = {};
    raw.forEach((r) => (counts[r.status] = Number(r.total)));

    return [
      { name: 'Menunggu', value: counts[PropertyApplicationStatus.PENDING] ?? 0 },
      {
        name: 'Disetujui',
        value: counts[PropertyApplicationStatus.APPROVED] ?? 0,
      },
      { name: 'Ditolak', value: counts[PropertyApplicationStatus.REJECTED] ?? 0 },
    ];
  }

  // =========================================================
  // PERTUMBUHAN PROPERTY OWNER (per bulan, 12 bulan)
  // diajukan (created_at) vs disetujui (verifiedAt, APPROVED)
  // =========================================================
  async getOwnerGrowth() {
    const submittedRaw = await this.ownerRepo
      .createQueryBuilder('o')
      .select("TO_CHAR(o.created_at, 'YYYY-MM')", 'month')
      .addSelect('COUNT(*)', 'total')
      .where("o.created_at >= NOW() - INTERVAL '12 months'")
      .groupBy('month')
      .getRawMany();

    const approvedRaw = await this.ownerRepo
      .createQueryBuilder('o')
      .select("TO_CHAR(o.verifiedAt, 'YYYY-MM')", 'month')
      .addSelect('COUNT(*)', 'total')
      .where('o.verificationStatus = :st', {
        st: PropertyOwnerVerificationStatus.APPROVED,
      })
      .andWhere('o.verifiedAt IS NOT NULL')
      .andWhere("o.verifiedAt >= NOW() - INTERVAL '12 months'")
      .groupBy('month')
      .getRawMany();

    const submitted = new Map<string, number>(
      submittedRaw.map((r) => [r.month, Number(r.total)]),
    );
    const approved = new Map<string, number>(
      approvedRaw.map((r) => [r.month, Number(r.total)]),
    );

    const result: { month: string; submitted: number; approved: number }[] = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        '0',
      )}`;
      result.push({
        month: key,
        submitted: submitted.get(key) ?? 0,
        approved: approved.get(key) ?? 0,
      });
    }
    return result;
  }

  // =========================================================
  // DISTRIBUSI RATING REVIEW (bintang 1-5)
  // =========================================================
  async getReviewRatingDistribution() {
    const raw = await this.reviewRepo
      .createQueryBuilder('r')
      .select('ROUND(r.rating)', 'star')
      .addSelect('COUNT(*)', 'total')
      .groupBy('star')
      .getRawMany();

    const map = new Map<number, number>(
      raw.map((r) => [Number(r.star), Number(r.total)]),
    );

    const distribution: { star: number; total: number }[] = [];
    for (let s = 1; s <= 5; s++) {
      distribution.push({ star: s, total: map.get(s) ?? 0 });
    }
    return distribution;
  }

  // =========================================================
  // JUMLAH PROPERTY PER ZONA (property terverifikasi)
  // =========================================================
  async getPropertyPerZone() {
    const raw = await this.propertyRepo
      .createQueryBuilder('p')
      .leftJoin('p.zone', 'zone')
      .select('zone.name', 'name')
      .addSelect('COUNT(p.id)', 'value')
      .where('p.status = :st', { st: PropertyStatusEnum.APPROVED })
      .groupBy('zone.id')
      .addGroupBy('zone.name')
      .orderBy('value', 'DESC')
      .getRawMany();

    return raw.map((r) => ({
      name: r.name ?? 'Tanpa Zona',
      value: Number(r.value),
    }));
  }

  // =========================================================
  // DISTRIBUSI USER (Property Owner vs Publik)
  // =========================================================
  async getUserDistribution() {
    const owner = await this.userRepo
      .createQueryBuilder('u')
      .where(':owner = ANY(u.roles)', {
        owner: PropertyRoleEnum.PROPERTY_OWNER,
      })
      .getCount();

    const publicOnly = await this.userRepo
      .createQueryBuilder('u')
      .where(':pub = ANY(u.roles)', { pub: PropertyRoleEnum.PUBLIC })
      .andWhere('NOT (:owner = ANY(u.roles))', {
        owner: PropertyRoleEnum.PROPERTY_OWNER,
      })
      .andWhere('NOT (:admin = ANY(u.roles))', {
        admin: PropertyRoleEnum.ADMIN,
      })
      .getCount();

    return [
      { name: 'Property Owner', value: owner },
      { name: 'Publik', value: publicOnly },
    ];
  }

  // =========================================================
  // AKTIVITAS TERBARU ADMIN (maks 3)
  // gabungan keputusan verifikasi property & property owner
  // =========================================================
  async getRecentActivities() {
    const apps = await this.appRepo.find({
      where: {
        status: In([
          PropertyApplicationStatus.APPROVED,
          PropertyApplicationStatus.REJECTED,
        ]),
      },
      relations: { user: true },
      order: { created_at: 'DESC' },
      take: 5,
    });

    const owners = await this.ownerRepo.find({
      where: {
        verificationStatus: In([
          PropertyOwnerVerificationStatus.APPROVED,
          PropertyOwnerVerificationStatus.REJECTED,
        ]),
      },
      relations: { user: true },
      order: { verifiedAt: 'DESC' },
      take: 5,
    });

    type Activity = {
      type: 'PROPERTY' | 'OWNER';
      title: string;
      description: string;
      status: string;
      created_at: Date;
    };

    const activities: Activity[] = [];

    apps.forEach((a) => {
      const approved = a.status === PropertyApplicationStatus.APPROVED;
      activities.push({
        type: 'PROPERTY',
        title: a.title ?? a.applicationCode ?? 'Pengajuan Property',
        description: `Verifikasi property oleh ${a.user?.name ?? 'pengguna'}`,
        status: approved ? 'approved' : 'rejected',
        created_at: (approved ? a.approvedAt : a.rejectedAt) ?? a.created_at,
      });
    });

    owners.forEach((o) => {
      const approved =
        o.verificationStatus === PropertyOwnerVerificationStatus.APPROVED;
      activities.push({
        type: 'OWNER',
        title: o.user?.name ?? o.fullName,
        description: 'Verifikasi pengajuan property owner',
        status: approved ? 'approved' : 'rejected',
        created_at: o.verifiedAt ?? o.created_at,
      });
    });

    return activities
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
      .slice(0, 3);
  }

  // =========================================================
  // PROPERTY DENGAN RATING TERTINGGI (top 5)
  // =========================================================
  async getTopRatedProperties() {
    const raw = await this.reviewRepo
      .createQueryBuilder('r')
      .leftJoin('r.property', 'p')
      .select('p.id', 'propertyId')
      .addSelect('COALESCE(p.title, p.displayName, p.code)', 'propertyName')
      .addSelect('AVG(r.rating)', 'averageRating')
      .addSelect('COUNT(r.id)', 'totalReviews')
      .where('p.id IS NOT NULL')
      .groupBy('p.id')
      .addGroupBy('p.title')
      .addGroupBy('p.displayName')
      .addGroupBy('p.code')
      .orderBy('AVG(r.rating)', 'DESC')
      .addOrderBy('COUNT(r.id)', 'DESC')
      .limit(5)
      .getRawMany();

    return raw.map((r) => ({
      propertyId: r.propertyId,
      propertyName: r.propertyName ?? 'Property',
      averageRating: Math.round(Number(r.averageRating) * 10) / 10,
      totalReviews: Number(r.totalReviews),
    }));
  }

  // =========================================================
  // OWNER DASHBOARD (di-scope ke property milik owner)
  // =========================================================
  async getOwnerStats(ownerId: string) {
    const [totalReviews, totalProperties, totalApplications, totalDeletions] =
      await Promise.all([
        this.reviewRepo
          .createQueryBuilder('r')
          .leftJoin('r.property', 'p')
          .where('p.ownerId = :id', { id: ownerId })
          .getCount(),
        this.propertyRepo.count({
          where: { ownerId, status: PropertyStatusEnum.APPROVED },
        }),
        this.appRepo
          .createQueryBuilder('app')
          .where('app.userId = :id', { id: ownerId })
          .andWhere('app.status != :draft', {
            draft: PropertyApplicationStatus.DRAFT,
          })
          .getCount(),
        this.deletionRepo.count({ where: { userId: ownerId } }),
      ]);

    return {
      totalReviews,
      totalProperties,
      totalApplications,
      totalDeletions,
    };
  }

  // TREN REVIEW (seluruh property owner, 14 hari)
  async getOwnerReviewTrend(ownerId: string) {
    const raw = await this.reviewRepo
      .createQueryBuilder('r')
      .leftJoin('r.property', 'p')
      .select("TO_CHAR(r.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'total')
      .where('p.ownerId = :id', { id: ownerId })
      .andWhere("r.created_at >= NOW() - INTERVAL '14 days'")
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    const map = new Map<string, number>(
      raw.map((r) => [r.date, Number(r.total)]),
    );
    const result: { date: string; total: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      result.push({ date: key, total: map.get(key) ?? 0 });
    }
    return result;
  }

  // DISTRIBUSI RATING (seluruh property owner)
  async getOwnerRatingDistribution(ownerId: string) {
    const raw = await this.reviewRepo
      .createQueryBuilder('r')
      .leftJoin('r.property', 'p')
      .select('ROUND(r.rating)', 'star')
      .addSelect('COUNT(*)', 'total')
      .where('p.ownerId = :id', { id: ownerId })
      .groupBy('star')
      .getRawMany();

    const map = new Map<number, number>(
      raw.map((r) => [Number(r.star), Number(r.total)]),
    );
    const distribution: { star: number; total: number }[] = [];
    for (let s = 1; s <= 5; s++) {
      distribution.push({ star: s, total: map.get(s) ?? 0 });
    }
    return distribution;
  }

  // REVIEW PER PROPERTY
  async getOwnerReviewPerProperty(ownerId: string) {
    const raw = await this.reviewRepo
      .createQueryBuilder('r')
      .leftJoin('r.property', 'p')
      .select('p.id', 'id')
      .addSelect('COALESCE(p.title, p.displayName, p.code)', 'name')
      .addSelect('COUNT(*)', 'value')
      .where('p.ownerId = :id', { id: ownerId })
      .groupBy('p.id')
      .addGroupBy('p.title')
      .addGroupBy('p.displayName')
      .addGroupBy('p.code')
      .orderBy('value', 'DESC')
      .limit(8)
      .getRawMany();

    return raw.map((r) => ({
      name: r.name ?? 'Property',
      value: Number(r.value),
    }));
  }

  // REVIEW TERBARU (maks 3)
  async getOwnerRecentReviews(ownerId: string) {
    const rows = await this.reviewRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.property', 'p')
      .leftJoinAndSelect('r.user', 'u')
      .where('p.ownerId = :id', { id: ownerId })
      .orderBy('r.created_at', 'DESC')
      .take(3)
      .getMany();

    return rows.map((r) => ({
      id: r.id,
      rating: Number(r.rating),
      comment: r.comment ?? null,
      reviewerName: r.user?.name ?? 'Pengguna',
      propertyName:
        r.property?.title ??
        r.property?.displayName ??
        r.property?.code ??
        'Property',
      created_at: r.created_at,
    }));
  }

  // AKTIVITAS TERBARU OWNER (maks 3)
  async getOwnerRecentActivities(ownerId: string) {
    const apps = await this.appRepo.find({
      where: { userId: ownerId },
      order: { created_at: 'DESC' },
      take: 5,
    });

    const deletions = await this.deletionRepo.find({
      where: { userId: ownerId },
      order: { created_at: 'DESC' },
      take: 5,
    });

    type Activity = {
      type: 'APPLICATION' | 'DELETION';
      title: string;
      description: string;
      status: string;
      created_at: Date;
    };

    const norm = (s: string) => s.toLowerCase();
    const activities: Activity[] = [];

    apps
      .filter((a) => a.status !== PropertyApplicationStatus.DRAFT)
      .forEach((a) => {
        const decided =
          a.status === PropertyApplicationStatus.APPROVED
            ? a.approvedAt
            : a.status === PropertyApplicationStatus.REJECTED
              ? a.rejectedAt
              : null;
        activities.push({
          type: 'APPLICATION',
          title: a.title ?? a.applicationCode ?? 'Pengajuan Property',
          description: 'Pengajuan property',
          status: norm(a.status),
          created_at: decided ?? a.created_at,
        });
      });

    deletions.forEach((d) => {
      activities.push({
        type: 'DELETION',
        title: d.propertyName,
        description: 'Pengajuan hapus property',
        status: norm(d.status),
        created_at: d.processedAt ?? d.created_at,
      });
    });

    return activities
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
      .slice(0, 3);
  }
}
