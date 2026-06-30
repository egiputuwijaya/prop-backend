import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';
import { Review } from 'src/modules/merchant/reviews/entities/review.entity';

@Injectable()
export class PublicService {
  constructor(
    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,
  ) {}

  // =========================
  // LANDING PAGE STATS (PUBLIC)
  // =========================
  async getLandingStats() {
    const approvedKiosks = await this.kioskAppRepo.find({
      where: { status: KioskApplicationStatus.APPROVED },
      relations: {
        kiosk: {
          zone: {
            location: true,
          },
        },
      },
      select: {
        id: true,
        kiosk: {
          id: true,
          zone: {
            id: true,
            location: { id: true },
          },
        },
      },
    });

    const totalMerchants = approvedKiosks.length;

    const uniqueZones = new Set(
      approvedKiosks
        .map((a) => a.kiosk?.zone?.id)
        .filter((id): id is string => !!id),
    );

    const uniqueLocations = new Set(
      approvedKiosks
        .map((a) => a.kiosk?.zone?.location?.id)
        .filter((id): id is string => !!id),
    );

    const ratingAgg = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(review.id)', 'count')
      .getRawOne();

    return {
      totalMerchants,
      verifiedPercentage: totalMerchants > 0 ? 100 : 0,
      totalZones: uniqueZones.size,
      totalLocations: uniqueLocations.size,
      averageRating: Number(ratingAgg?.average) || 0,
      totalReviews: Number(ratingAgg?.count) || 0,
    };
  }

  // =========================
  // GET ALL APPROVED KIOSK
  // =========================
  async findAllKiosks() {
    const data = await this.kioskAppRepo.find({
      where: {
        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        kiosk: {
          zone: {
            location: true,
          },

          pannellums: true,
        },

        productPhotos: true,
      },
      order: {
        kiosk: {
          pannellums: {
            order: 'ASC',
          },
        },
      },
    });

    const kioskIds = data
      .map((app) => app.kiosk?.id)
      .filter((id): id is string => !!id);

    const ratingsByKiosk = new Map<
      string,
      { averageRating: number; totalReviews: number }
    >();

    if (kioskIds.length > 0) {
      const ratings = await this.reviewRepo
        .createQueryBuilder('review')
        .select('review.kiosk_id', 'kioskId')
        .addSelect('AVG(review.rating)', 'average')
        .addSelect('COUNT(review.id)', 'count')
        .where('review.kiosk_id IN (:...kioskIds)', { kioskIds })
        .groupBy('review.kiosk_id')
        .getRawMany();

      ratings.forEach((r) => {
        ratingsByKiosk.set(r.kioskId, {
          averageRating: Number(r.average) || 0,
          totalReviews: Number(r.count) || 0,
        });
      });
    }

    return data.map((app) => {
      const agg = app.kiosk?.id ? ratingsByKiosk.get(app.kiosk.id) : undefined;

      return {
        ...app,
        products: app.products
          ? app.products.split(',').map((p) => p.trim())
          : [],

        facilities: app.facilities
          ? app.facilities
              .split(',')
              .map((f) => f.trim())
              .filter(Boolean)
          : [],

        productPhotos: app.productPhotos
          ?.sort((a, b) => a.order - b.order)
          .map((p) => ({
            id: p.id,
            filePath: p.filePath,
            caption: p.caption,
            order: p.order,
          })),

        pannellums:
          app.kiosk?.pannellums
            ?.sort((a, b) => a.order - b.order)
            .map((p) => ({
              id: p.id,
              filePath: p.filePath,
              label: p.label,
              order: p.order,
              haov: p.haov ?? 360,
              vaov: p.vaov ?? 180,
              voffset: p.voffset ?? 0,
            })) ?? [],

        priceMonthly:
          app.priceMonthly != null ? Number(app.priceMonthly) : null,
        areaSqm: app.areaSqm != null ? Number(app.areaSqm) : null,
        contractMinMonths: app.contractMinMonths ?? null,

        location: app.kiosk?.zone?.location?.name || '-',
        zone: app.kiosk?.zone?.name || '-',
        averageRating: agg?.averageRating ?? 0,
        totalReviews: agg?.totalReviews ?? 0,
      };
    });
  }

  // =========================
  // GET DETAIL KIOS
  // =========================
  async findOneKiosk(kioskId: string) {
    const app = await this.kioskAppRepo.findOne({
      where: {
        kiosk: { id: kioskId },
        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        kiosk: {
          zone: {
            location: true,
          },

          pannellums: true,
        },

        productPhotos: true,

        user: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Kiosk not found');
    }

    const kioskGeom = app.kiosk?.geometry as any;
    const zoneGeom = app.kiosk?.zone?.geom as any;

    const kioskCoord = kioskGeom?.coordinates?.[0]?.[0];
    const zoneCoord = zoneGeom?.coordinates?.[0]?.[0];

    const ratingAgg = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.kiosk_id = :kioskId', { kioskId: app.kiosk?.id })
      .getRawOne();

    return {
      ...app,

      ownerName: app.user?.name || null,
      phone: app.user?.phone || null,

      products: app.products
        ? app.products.split(',').map((p) => p.trim())
        : [],

      facilities: app.facilities
        ? app.facilities
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean)
        : [],

      productPhotos: app.productPhotos
        ?.sort((a, b) => a.order - b.order)
        .map((p) => ({
          id: p.id,
          filePath: p.filePath,
          caption: p.caption,
          order: p.order,
        })),

      pannellums:
        app.kiosk?.pannellums
          ?.sort((a, b) => a.order - b.order)
          .map((p) => ({
            id: p.id,
            filePath: p.filePath,
            label: p.label,
            order: p.order,
            haov: p.haov ?? 360,
            vaov: p.vaov ?? 180,
            voffset: p.voffset ?? 0,
          })) ?? [],

      priceMonthly: app.priceMonthly != null ? Number(app.priceMonthly) : null,
      areaSqm: app.areaSqm != null ? Number(app.areaSqm) : null,
      contractMinMonths: app.contractMinMonths ?? null,

      kiosk: {
        ...(app.kiosk ?? {}),

        coordinates: kioskCoord
          ? {
              lat: Number(kioskCoord[1]),
              lng: Number(kioskCoord[0]),
            }
          : null,

        zone: {
          ...(app.kiosk?.zone ?? {}),
          coordinates: zoneCoord
            ? {
                lat: Number(zoneCoord[1]),
                lng: Number(zoneCoord[0]),
              }
            : null,
          location: app.kiosk?.zone?.location || null,
        },
      },

      averageRating: Number(ratingAgg?.average) || 0,
      totalReviews: Number(ratingAgg?.count) || 0,
    };
  }
}
