import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';

import { Kiosk } from '../../kiosks/entities/kiosk.entity';
import { Review } from '../../reviews/entities/review.entity';

import {
  KioskApplication,
  KioskApplicationStatus,
} from '../../merchants/entities/kiosk-application.entity';

@Injectable()
export class MerchantDashboardService {
  constructor(
    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,

    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,

    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,
  ) {}

  // =========================
  // DASHBOARD MERCHANT
  // =========================
  async getMerchantStats(userId: string) {
    // =========================
    // ALL APPLICATIONS
    // =========================
    const allApplications = await this.kioskAppRepo.find({
      where: {
        user: { id: userId },
      },

      relations: {
        kiosk: true,
      },
    });

    // =========================
    // APPROVED APPLICATIONS
    // =========================
    const approvedApplications = allApplications.filter(
      (app) => app.status === KioskApplicationStatus.APPROVED,
    );

    // =========================
    // APPROVED KIOSK IDS
    // =========================
    const kioskIds = approvedApplications
      .map((app) => app.kiosk?.id)
      .filter(Boolean);

    if (!kioskIds.length) {
      return {
        totalKiosk: 0,
        totalReview: 0,

        totalApplications: allApplications.filter(
          (app) => app.status === KioskApplicationStatus.PENDING,
        ).length,

        totalDeletionApplications: 0,

        reviewTrend: [],

        ratingDistribution: {
          1: 0,
          2: 0,
          3: 0,
          4: 0,
          5: 0,
        },

        reviewPerKiosk: [],

        recentActivities: [],

        recentReviews: [],
      };
    }

    // =========================
    // TOTAL KIOS
    // =========================
    const totalKiosk = new Set(kioskIds).size;

    // =========================
    // TOTAL REVIEW
    // =========================
    const totalReview = await this.reviewRepo.count({
      where: {
        kiosk: {
          id: In(kioskIds),
        },
      },
    });

    // =========================
    // TOTAL APPLICATIONS
    // =========================
    const totalApplications = allApplications.filter(
      (app) => app.status === KioskApplicationStatus.PENDING,
    ).length;

    // =========================
    // TOTAL DELETE APPLICATIONS
    // =========================
    const totalDeletionApplications = 0;

    // =========================
    // REVIEW TREND (7 HARI)
    // =========================
    const rawTrend = await this.reviewRepo
      .createQueryBuilder('review')
      .select("TO_CHAR(review.created_at, 'YYYY-MM-DD')", 'date')
      .addSelect('COUNT(*)', 'total')
      .where('review.kiosk_id IN (:...kioskIds)', {
        kioskIds,
      })
      .andWhere("review.created_at >= NOW() - INTERVAL '7 days'")
      .groupBy('date')
      .orderBy('date', 'ASC')
      .getRawMany();

    const formatDateISO = (date: Date) => {
      const year = date.getFullYear();

      const month = String(date.getMonth() + 1).padStart(2, '0');

      const day = String(date.getDate()).padStart(2, '0');

      return `${year}-${month}-${day}`;
    };

    const last7Days: string[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();

      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);

      last7Days.push(formatDateISO(d));
    }

    const trendMap = new Map(
      rawTrend.map((item) => [item.date, Number(item.total)]),
    );

    const reviewTrend = last7Days.map((date) => ({
      date,
      total: trendMap.get(date) || 0,
    }));

    // =========================
    // RATING DISTRIBUTION
    // =========================
    const rawRating = await this.reviewRepo
      .createQueryBuilder('review')
      .leftJoin('review.kiosk', 'kiosk')
      .select('review.rating', 'rating')
      .addSelect('COUNT(*)', 'total')
      .where('kiosk.id IN (:...kioskIds)', {
        kioskIds,
      })
      .groupBy('review.rating')
      .getRawMany();

    const ratingMap: Record<number, number> = {
      1: 0,
      2: 0,
      3: 0,
      4: 0,
      5: 0,
    };

    rawRating.forEach((item) => {
      let rating = Number(item.rating);

      if (isNaN(rating)) return;

      rating = Math.floor(rating);

      if (rating < 1 || rating > 5) return;

      ratingMap[rating] = (ratingMap[rating] || 0) + Number(item.total);
    });

    const ratingDistribution = Object.entries(ratingMap).map(
      ([star, total]) => ({
        name: `${star}★`,
        value: total,
      }),
    );

    // =========================
    // REVIEW PER KIOS
    // =========================
    const rawReviewPerKiosk = await this.kioskRepo
      .createQueryBuilder('kiosk')
      .leftJoin('reviews', 'review', 'review.kiosk_id = kiosk.id')
      .select('kiosk.displayName', 'name')
      .addSelect('COUNT(review.id)', 'value')
      .where('kiosk.id IN (:...kioskIds)', {
        kioskIds,
      })
      .groupBy('kiosk.id')
      .addGroupBy('kiosk.displayName')
      .orderBy('value', 'DESC')
      .getRawMany();

    const reviewPerKiosk = rawReviewPerKiosk.map((item) => ({
      name: item.name || 'Kios Tanpa Nama',
      value: Number(item.value),
    }));

    // =========================
    // RECENT ACTIVITIES
    // =========================
    const recentActivities = allApplications
      .sort((a, b) => b.created_at.getTime() - a.created_at.getTime())
      .slice(0, 5)
      .map((app) => ({
        type: 'APPLICATION',
        title: 'Pengajuan kios',
        date: app.created_at,
      }));

    // =========================
    // RECENT REVIEWS
    // =========================
    const recentReviews = await this.reviewRepo.find({
      where: {
        kiosk: {
          id: In(kioskIds),
        },
      },

      relations: {
        kiosk: true,
        user: true,
      },

      order: {
        created_at: 'DESC',
      },

      take: 5,
    });

    return {
      totalKiosk,
      totalReview,
      totalApplications,
      totalDeletionApplications,

      reviewTrend,

      ratingDistribution,

      reviewPerKiosk,

      recentActivities,

      recentReviews,
    };
  }
}
