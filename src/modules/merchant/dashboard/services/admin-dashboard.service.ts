import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Location } from '../../kiosks/entities/location.entity';
import { Zone } from '../../kiosks/entities/zone.entity';
import { Kiosk } from '../../kiosks/entities/kiosk.entity';
import { User } from '../../auth/entities/user.entity';
import { Review } from 'src/modules/merchant/reviews/entities/review.entity';
import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

@Injectable()
export class AdminDashboardService {
  constructor(
    @InjectRepository(Location)
    private readonly locationRepo: Repository<Location>,

    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,

    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,

    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,

    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,
  ) {}

  // =========================
  // ADMIN: DASHBOARD STATUS
  // =========================
  async getAdminStats(locationId?: string, zoneId?: string) {
    // =========================
    // LOCATIONS
    // =========================
    const locations = await this.locationRepo.count();

    // =========================
    // ZONES
    // =========================
    const zoneQuery = this.zoneRepo.createQueryBuilder('zone');

    if (locationId) {
      zoneQuery.andWhere('zone.locationId = :locationId', {
        locationId,
      });
    }

    const zones = await zoneQuery.getCount();

    // =========================
    // KIOS
    // =========================
    const kiosQuery = this.kioskRepo
      .createQueryBuilder('kiosk')
      .leftJoin('kiosk.zone', 'zone');

    if (locationId) {
      kiosQuery.andWhere('zone.locationId = :locationId', {
        locationId,
      });
    }

    if (zoneId) {
      kiosQuery.andWhere('zone.id = :zoneId', {
        zoneId,
      });
    }

    const kios = await kiosQuery.getCount();

    // =========================
    // USERS
    // =========================
    const totalUsers = await this.userRepo.count();

    const merchantUsers = await this.userRepo
      .createQueryBuilder('user')
      .where(':role = ANY(user.roles)', {
        role: 'MERCHANT',
      })
      .getCount();

    const publicUsers = await this.userRepo
      .createQueryBuilder('user')
      .where(':role = ANY(user.roles)', {
        role: 'PUBLIC',
      })
      .getCount();

    // =========================
    // APPLICATIONS
    // =========================
    const totalApplications = await this.kioskAppRepo.count();

    const pendingApplications = await this.kioskAppRepo.count({
      where: {
        status: KioskApplicationStatus.PENDING,
      },
    });

    const approvedApplications = await this.kioskAppRepo.count({
      where: {
        status: KioskApplicationStatus.APPROVED,
      },
    });

    const rejectedApplications = await this.kioskAppRepo.count({
      where: {
        status: KioskApplicationStatus.REJECTED,
      },
    });

    const draftApplications = await this.kioskAppRepo.count({
      where: {
        status: KioskApplicationStatus.DRAFT,
      },
    });

    // =========================
    // TODAY APPLICATIONS
    // =========================
    const todayApplications = await this.kioskAppRepo
      .createQueryBuilder('application')
      .where('DATE(application.created_at) = CURRENT_DATE')
      .getCount();

    // =========================
    // WEEKLY APPLICATIONS
    // =========================
    const weeklyApplications = await this.kioskAppRepo
      .createQueryBuilder('application')
      .where("application.created_at >= NOW() - INTERVAL '7 days'")
      .getCount();

    // =========================
    // MONTHLY APPLICATIONS
    // =========================
    const monthlyApplications = await this.kioskAppRepo
      .createQueryBuilder('application')
      .where("application.created_at >= NOW() - INTERVAL '30 days'")
      .getCount();

    // =========================
    // REVIEWS
    // =========================
    const totalReviews = await this.reviewRepo.count();

    const avgRatingRaw = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avg')
      .getRawOne();

    const averageRating = Number(avgRatingRaw?.avg || 0);

    // =========================
    // RETURN
    // =========================
    return {
      locations,
      zones,
      kios,

      users: {
        total: totalUsers,
        merchant: merchantUsers,
        public: publicUsers,
      },

      applications: {
        total: totalApplications,

        pending: pendingApplications,

        approved: approvedApplications,

        rejected: rejectedApplications,

        draft: draftApplications,

        today: todayApplications,

        weekly: weeklyApplications,

        monthly: monthlyApplications,
      },

      reviews: {
        total: totalReviews,

        averageRating,
      },
    };
  }

  // =========================
  // ADMIN: APPLICATION CHART
  // =========================
  async getAdminApplicationChart() {
    const rawData = await this.kioskAppRepo
      .createQueryBuilder('application')
      .select("TO_CHAR(application.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'total')
      .where("application.created_at >= NOW() - INTERVAL '7 days'")
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    // =========================
    // FORMAT DATE
    // =========================
    const formatDateISO = (date: Date) => {
      const year = date.getFullYear();

      const month = String(date.getMonth() + 1).padStart(2, '0');

      const day = String(date.getDate()).padStart(2, '0');

      return `${year}-${month}-${day}`;
    };

    // =========================
    // LAST 7 DAYS
    // =========================
    const last7Days: string[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();

      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);

      last7Days.push(formatDateISO(d));
    }

    // =========================
    // MAP RESULT
    // =========================
    const dataMap = new Map(
      rawData.map((item) => [item.date, Number(item.total)]),
    );

    // =========================
    // FINAL RESULT
    // =========================
    return last7Days.map((date) => ({
      date,
      total: dataMap.get(date) || 0,
    }));
  }

  // =========================
  // ADMIN: APPLICATION STATUS
  // =========================
  async getAdminApplicationStatus() {
    const rawData = await this.kioskAppRepo
      .createQueryBuilder('application')
      .select('application.status', 'status')
      .addSelect('COUNT(*)', 'total')
      .groupBy('application.status')
      .getRawMany();

    // =========================
    // DEFAULT STATUS
    // =========================
    const statusMap = {
      draft: 0,
      pending: 0,
      approved: 0,
      rejected: 0,
    };

    // =========================
    // MAP DATABASE RESULT
    // =========================
    rawData.forEach((item) => {
      statusMap[item.status] = Number(item.total);
    });

    // =========================
    // FINAL RESULT
    // =========================
    return [
      {
        name: 'Draft',
        value: statusMap.draft,
      },

      {
        name: 'Pending',
        value: statusMap.pending,
      },

      {
        name: 'Approved',
        value: statusMap.approved,
      },

      {
        name: 'Rejected',
        value: statusMap.rejected,
      },
    ];
  }

  // =========================
  // ADMIN: RECENT ACTIVITIES
  // =========================
  async getAdminRecentActivities() {
    // =========================
    // RECENT APPLICATIONS
    // =========================
    const recentApplications = await this.kioskAppRepo.find({
      relations: {
        kiosk: true,
        user: true,
      },

      order: {
        created_at: 'DESC',
      },

      take: 5,
    });

    // =========================
    // RECENT REVIEWS
    // =========================
    const recentReviews = await this.reviewRepo.find({
      relations: {
        kiosk: true,
        user: true,
      },

      order: {
        created_at: 'DESC',
      },

      take: 5,
    });

    // =========================
    // FORMAT APPLICATIONS
    // =========================
    const applicationActivities = recentApplications.map((app) => ({
      type: 'APPLICATION',

      title: 'Pengajuan kios baru',

      description: app.businessName || app.kiosk?.displayName || 'Kios baru',

      status: app.status,

      created_at: app.created_at,
    }));

    // =========================
    // FORMAT REVIEWS
    // =========================
    const reviewActivities = recentReviews.map((review) => ({
      type: 'REVIEW',

      title: 'Review baru',

      description: `${
        review.kiosk?.displayName || 'Kios'
      } mendapat rating ${review.rating}`,

      created_at: review.created_at,
    }));

    // =========================
    // COMBINE + SORT
    // =========================
    const activities = [...applicationActivities, ...reviewActivities];

    activities.sort((a, b) => b.created_at.getTime() - a.created_at.getTime());

    // =========================
    // FINAL RESULT
    // =========================
    return activities.slice(0, 10);
  }

  // =========================
  // ADMIN: REVIEW ANALYTICS
  // =========================
  async getAdminReviewAnalytics() {
    // =========================
    // TOTAL REVIEWS
    // =========================
    const totalReviews = await this.reviewRepo.count();

    // =========================
    // AVERAGE RATING
    // =========================
    const avgRatingRaw = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'avg')
      .getRawOne();

    const averageRating = Number(avgRatingRaw?.avg || 0);

    // =========================
    // NEGATIVE REVIEWS
    // =========================
    const negativeReviews = await this.reviewRepo
      .createQueryBuilder('review')
      .where('review.rating <= :rating', {
        rating: 2,
      })
      .getCount();

    // =========================
    // RATING DISTRIBUTION
    // =========================
    const rawRatings = await this.reviewRepo
      .createQueryBuilder('review')
      .select('review.rating', 'rating')
      .addSelect('COUNT(*)', 'total')
      .groupBy('review.rating')
      .orderBy('review.rating', 'ASC')
      .getRawMany();

    const distributionMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    rawRatings.forEach((item) => {
      const rating = Math.floor(Number(item.rating));

      if (rating >= 1 && rating <= 5) {
        distributionMap[rating] = Number(item.total);
      }
    });

    // =========================
    // FINAL DISTRIBUTION
    // =========================
    const ratingDistribution = [
      {
        star: 1,
        total: distributionMap[1],
      },

      {
        star: 2,
        total: distributionMap[2],
      },

      {
        star: 3,
        total: distributionMap[3],
      },

      {
        star: 4,
        total: distributionMap[4],
      },

      {
        star: 5,
        total: distributionMap[5],
      },
    ];

    // =========================
    // RETURN
    // =========================
    return {
      totalReviews,

      averageRating,

      negativeReviews,

      ratingDistribution,
    };
  }

  // =========================
  // ADMIN: TOP RATED KIOS
  // =========================
  async getAdminTopRatedKios() {
    const rawData = await this.reviewRepo
      .createQueryBuilder('review')

      .leftJoin('review.kiosk', 'kiosk')

      // JOIN APPLICATION
      .leftJoin('kiosk.applications', 'application')

      // JOIN OWNER
      .leftJoin('application.user', 'owner')

      .select('kiosk.id', 'kioskId')

      .addSelect('kiosk.displayName', 'kioskName')

      // USER NAME
      .addSelect('owner.name', 'ownerName')

      .addSelect('AVG(review.rating)', 'averageRating')

      .addSelect('COUNT(review.id)', 'totalReviews')

      .where('kiosk.id IS NOT NULL')

      .andWhere('application.status = :status', {
        status: 'approved',
      })

      .groupBy('kiosk.id')

      .addGroupBy('kiosk.displayName')

      // GROUP OWNER NAME
      .addGroupBy('owner.name')

      .orderBy('AVG(review.rating)', 'DESC')

      .addOrderBy('COUNT(review.id)', 'DESC')

      .limit(5)

      .getRawMany();

    return rawData.map((item) => ({
      kioskId: item.kioskId,

      kioskName: item.kioskName || 'Kios Tanpa Nama',

      ownerName: item.ownerName || 'Pemilik Tidak Diketahui',

      averageRating: Number(Number(item.averageRating || 0).toFixed(1)),

      totalReviews: Number(item.totalReviews || 0),
    }));
  }

  // =========================
  // ADMIN: ZONE STATISTICS
  // =========================
  async getAdminZoneStatistics() {
    const rawData = await this.zoneRepo
      .createQueryBuilder('zone')

      .leftJoin('zone.kiosks', 'kiosk')

      .select('zone.id', 'zoneId')

      .addSelect('zone.name', 'zoneName')

      .addSelect('COUNT(kiosk.id)', 'totalKios')

      .groupBy('zone.id')

      .addGroupBy('zone.name')

      .orderBy('totalKios', 'DESC')

      .getRawMany();

    return rawData.map((item) => ({
      zoneId: item.zoneId,

      zoneName: item.zoneName || 'Zona Tanpa Nama',

      totalKios: Number(item.totalKios),
    }));
  }

  // =========================
  // ADMIN: MERCHANT GROWTH
  // =========================
  async getAdminMerchantGrowthChart() {
    const rawData = await this.userRepo
      .createQueryBuilder('user')

      .select("TO_CHAR(user.created_at, 'YYYY-MM')", 'month')

      .addSelect('COUNT(*)', 'total')

      .where(':role = ANY(user.roles)', {
        role: 'MERCHANT',
      })

      .andWhere("user.created_at >= NOW() - INTERVAL '12 months'")

      .groupBy('month')

      .orderBy('month', 'ASC')

      .getRawMany();

    // =========================
    // LAST 12 MONTHS
    // =========================
    const months: string[] = [];

    for (let i = 11; i >= 0; i--) {
      const d = new Date();

      d.setMonth(d.getMonth() - i);

      const year = d.getFullYear();

      const month = String(d.getMonth() + 1).padStart(2, '0');

      months.push(`${year}-${month}`);
    }

    // =========================
    // MAP RESULT
    // =========================
    const dataMap = new Map(
      rawData.map((item) => [item.month, Number(item.total)]),
    );

    // =========================
    // FINAL RESULT
    // =========================
    return months.map((month) => ({
      month,

      total: dataMap.get(month) || 0,
    }));
  }

  // =========================
  // ADMIN: KIOS PER ZONE
  // =========================
  async getAdminKiosPerZone(locationId?: string, zoneId?: string) {
    const query = this.zoneRepo
      .createQueryBuilder('zone')
      .leftJoin('zone.kiosks', 'kiosk')
      .select('zone.name', 'name')
      .addSelect('COUNT(kiosk.id)', 'value')
      .groupBy('zone.id');

    if (locationId) {
      query.andWhere('zone.locationId = :locationId', { locationId });
    }

    if (zoneId) {
      query.andWhere('zone.id = :zoneId', { zoneId });
    }

    return query.getRawMany();
  }
}
