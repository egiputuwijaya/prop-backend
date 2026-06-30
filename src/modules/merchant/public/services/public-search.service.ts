import { Injectable, NotFoundException } from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';

import { Repository } from 'typeorm';

import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

import { ReviewService } from 'src/modules/merchant/reviews/services/review.service';

import { KioskTransformer } from '../transformers/kiosk.transformer';

import { GlobalSearchDto } from '../dto/global-search.dto';

@Injectable()
export class PublicSearchService {
  constructor(
    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,

    private readonly kioskTransformer: KioskTransformer,

    private readonly reviewService: ReviewService,
  ) {}

  // =========================================
  // GLOBAL SEARCH
  // =========================================
  async search(dto: GlobalSearchDto) {
    const { q, zone, minRating, sort = 'latest', page = 1, limit = 12 } = dto;

    // =========================================
    // PAGINATION
    // =========================================
    const skip = (page - 1) * limit;

    // =========================================
    // BASE QUERY
    // =========================================
    const query = this.kioskAppRepo
      .createQueryBuilder('app')

      .leftJoinAndSelect('app.kiosk', 'kiosk')

      .leftJoinAndSelect('kiosk.zone', 'zone')

      .leftJoinAndSelect('zone.location', 'location')

      .leftJoinAndSelect('app.productPhotos', 'productPhotos')

      .where('app.status = :status', {
        status: KioskApplicationStatus.APPROVED,
      });

    // =========================================
    // KEYWORD SEARCH
    // =========================================
    if (q?.trim()) {
      query.andWhere(
        `
        (
          LOWER(app.businessName) LIKE LOWER(:q)

          OR LOWER(app.products) LIKE LOWER(:q)

          OR LOWER(zone.name) LIKE LOWER(:q)

          OR LOWER(location.name) LIKE LOWER(:q)
        )
        `,
        {
          q: `%${q.trim()}%`,
        },
      );
    }

    // =========================================
    // ZONE FILTER
    // =========================================
    // Frontend should send zone.id
    // =========================================
    if (zone?.trim()) {
      query.andWhere('zone.id = :zoneId', {
        zoneId: zone,
      });
    }

    // =========================================
    // SORTING
    // =========================================
    switch (sort) {
      case 'latest':
        query.orderBy('app.created_at', 'DESC');
        break;

      case 'oldest':
        query.orderBy('app.created_at', 'ASC');
        break;

      default:
        query.orderBy('app.created_at', 'DESC');
        break;
    }

    // =========================================
    // PAGINATION
    // =========================================
    query.skip(skip).take(limit);

    // =========================================
    // EXECUTE QUERY
    // =========================================
    const [data] = await query.getManyAndCount();

    // =========================================
    // TRANSFORM
    // =========================================
    const transformed = this.kioskTransformer.toList(data);

    // =========================================
    // ENRICH REVIEW DATA
    // =========================================
    const enriched = await Promise.all(
      transformed.map(async (item) => {
        const kioskId = item.kiosk?.id;

        if (!kioskId) {
          return {
            ...item,

            averageRating: 0,

            totalReviews: 0,
          };
        }

        const aggregate = await this.reviewService.getAggregate(kioskId);

        return {
          ...item,

          averageRating: Number(aggregate.averageRating || 0),

          totalReviews: Number(aggregate.totalReviews || 0),
        };
      }),
    );

    // =========================================
    // FILTER MIN RATING
    // =========================================
    let filtered = enriched;

    if (typeof minRating === 'number' && !Number.isNaN(minRating)) {
      filtered = filtered.filter(
        (item) => Number(item.averageRating || 0) >= Number(minRating),
      );
    }

    // =========================================
    // SORT TOP RATED
    // =========================================
    switch (sort) {
      case 'top-rated':
        filtered = filtered.sort((a, b) => {
          // rating desc
          if (b.averageRating !== a.averageRating) {
            return b.averageRating - a.averageRating;
          }

          // fallback: reviews desc
          return b.totalReviews - a.totalReviews;
        });

        break;

      case 'most-reviewed':
        filtered = filtered.sort((a, b) => b.totalReviews - a.totalReviews);

        break;

      case 'a-z':
        filtered = filtered.sort((a, b) =>
          String(a.businessName).localeCompare(String(b.businessName)),
        );

        break;

      case 'z-a':
        filtered = filtered.sort((a, b) =>
          String(b.businessName).localeCompare(String(a.businessName)),
        );

        break;
    }

    // =========================================
    // REAL TOTAL AFTER FILTER
    // =========================================
    const filteredTotal = filtered.length;

    // =========================================
    // FINAL PAGINATION AFTER FILTER
    // =========================================
    const paginatedData = filtered.slice(0, limit);

    // =========================================
    // RESPONSE
    // =========================================
    return {
      data: paginatedData,

      meta: {
        page,

        limit,

        total: filteredTotal,

        totalPages: Math.ceil(filteredTotal / limit),

        hasNextPage: page < Math.ceil(filteredTotal / limit),

        hasPreviousPage: page > 1,
      },
    };
  }

  // =========================================
  // GET AVAILABLE ZONES
  // =========================================
  async getAvailableZones() {
    const query = this.kioskAppRepo
      .createQueryBuilder('app')

      .leftJoin('app.kiosk', 'kiosk')

      .leftJoin('kiosk.zone', 'zone')

      .where('app.status = :status', {
        status: KioskApplicationStatus.APPROVED,
      })

      .select('zone.id', 'id')

      .addSelect('zone.name', 'name')

      .addSelect('COUNT(app.id)', 'totalKiosks')

      .groupBy('zone.id')

      .addGroupBy('zone.name')

      .orderBy('zone.name', 'ASC');

    const zones = await query.getRawMany();

    return zones.map((zone) => ({
      id: zone.id,

      name: zone.name,

      totalKiosks: Number(zone.totalKiosks || 0),
    }));
  }

  // =========================================
  // EXPLORE METADATA
  // =========================================
  async getExploreMetadata() {
    const totalKiosks = await this.kioskAppRepo.count({
      where: {
        status: KioskApplicationStatus.APPROVED,
      },
    });

    const zones = await this.getAvailableZones();

    let totalReviews = 0;

    try {
      const kiosks = await this.kioskAppRepo.find({
        where: {
          status: KioskApplicationStatus.APPROVED,
        },

        relations: {
          kiosk: true,
        },
      });

      const aggregates = await Promise.all(
        kiosks.map(async (item) => {
          if (!item.kiosk?.id) {
            return 0;
          }

          const aggregate = await this.reviewService.getAggregate(
            item.kiosk.id,
          );

          return Number(aggregate.totalReviews || 0);
        }),
      );

      totalReviews = aggregates.reduce((acc, curr) => acc + curr, 0);
    } catch {
      totalReviews = 0;
    }

    return {
      totalKiosks,

      totalZones: zones.length,

      totalReviews,
    };
  }
}
