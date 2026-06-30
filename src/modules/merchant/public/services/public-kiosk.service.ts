import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

import { ReviewService } from 'src/modules/merchant/reviews/services/review.service';

import { KioskTransformer } from '../transformers/kiosk.transformer';
import { PaginationQueryDto } from '../dto/pagination-query.dto';

@Injectable()
export class PublicKioskService {
  constructor(
    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,

    private readonly kioskTransformer: KioskTransformer,

    private readonly reviewService: ReviewService,
  ) {}

  // =========================================
  // BASE PUBLIC QUERY
  // =========================================
  private createPublicKioskQuery() {
    return this.kioskAppRepo
      .createQueryBuilder('app')

      .leftJoinAndSelect('app.kiosk', 'kiosk')

      .leftJoinAndSelect('kiosk.zone', 'zone')

      .leftJoinAndSelect('zone.location', 'location')

      .leftJoinAndSelect('app.productPhotos', 'productPhotos')

      .where('app.status = :status', {
        status: KioskApplicationStatus.APPROVED,
      });
  }

  // =========================================
  // ENRICH REVIEW DATA
  // =========================================
  private async enrichKioskRatings(kiosks: any[]) {
    return Promise.all(
      kiosks.map(async (item) => {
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
  }

  // =========================================
  // GET POPULAR KIOSKS
  // =========================================
  private async getPopularKiosks(limit = 6) {
    // =====================================
    // QUERY
    // =====================================
    const query = this.createPublicKioskQuery();

    // =====================================
    // FETCH
    // =====================================
    const data = await query.getMany();

    // =====================================
    // TRANSFORM
    // =====================================
    const transformed = this.kioskTransformer.toList(data);

    // =====================================
    // ENRICH RATINGS
    // =====================================
    const enriched = await this.enrichKioskRatings(transformed);

    // =====================================
    // SORT MOST REVIEWED
    // =====================================
    const sorted = enriched.sort((a, b) => {
      // reviews desc
      if (b.totalReviews !== a.totalReviews) {
        return b.totalReviews - a.totalReviews;
      }

      // fallback rating desc
      return b.averageRating - a.averageRating;
    });

    // =====================================
    // LIMIT
    // =====================================
    return sorted.slice(0, limit);
  }

  // =========================================
  // GET TOP RATED KIOSKS
  // =========================================
  private async getTopRatedKiosks(limit = 6) {
    // =====================================
    // QUERY
    // =====================================
    const query = this.createPublicKioskQuery();

    // =====================================
    // FETCH
    // =====================================
    const data = await query.getMany();

    // =====================================
    // TRANSFORM
    // =====================================
    const transformed = this.kioskTransformer.toList(data);

    // =====================================
    // ENRICH RATINGS
    // =====================================
    const enriched = await this.enrichKioskRatings(transformed);

    // =====================================
    // FILTER MINIMUM REVIEWS
    // =====================================
    const filtered = enriched.filter(
      (item) => Number(item.totalReviews || 0) >= 3,
    );

    // =====================================
    // SORT TOP RATED
    // =====================================
    const sorted = filtered.sort((a, b) => {
      // rating desc
      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }

      // fallback review desc
      return b.totalReviews - a.totalReviews;
    });

    // =====================================
    // LIMIT
    // =====================================
    return sorted.slice(0, limit);
  }

  // =========================================
  // HOMEPAGE DATA
  // =========================================
  async getHomepageData() {
    // =====================================
    // FETCH PARALLEL
    // =====================================
    const [popularKiosks, topRatedKiosks] = await Promise.all([
      this.getPopularKiosks(),

      this.getTopRatedKiosks(),
    ]);

    // =====================================
    // RESPONSE
    // =====================================
    return {
      popularKiosks,

      topRatedKiosks,
    };
  }

  // =========================
  // GET ALL APPROVED KIOSK
  // =========================
  async findAll(dto: PaginationQueryDto) {
    const { page = 1, limit = 10 } = dto;

    // =========================================
    // PAGINATION
    // =========================================
    const skip = (page - 1) * limit;

    // =========================================
    // QUERY
    // =========================================
    const [data, total] = await this.kioskAppRepo.findAndCount({
      where: {
        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        kiosk: {
          zone: {
            location: true,
          },
        },

        productPhotos: true,
      },

      select: {
        id: true,
        created_at: true,
        updated_at: true,

        businessName: true,
        businessDescription: true,
        products: true,
        openHour: true,
        closeHour: true,

        facebook: true,
        instagram: true,
        tiktok: true,

        logoUrl: true,

        productPhotos: {
          id: true,
          filePath: true,
          caption: true,
          order: true,
        },

        kiosk: {
          id: true,
          code: true,
          sequence: true,
          displayName: true,

          geometry: true,

          zone: {
            id: true,
            name: true,
            code: true,
            description: true,
            geom: true,

            location: {
              id: true,
              name: true,
            },
          },
        },
      },

      order: {
        created_at: 'DESC',
      },

      skip,
      take: limit,
    });

    // =========================================
    // TRANSFORM
    // =========================================
    const transformed = this.kioskTransformer.toList(data);

    // =========================================
    // AGGREGATE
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

          averageRating: aggregate.averageRating,

          totalReviews: aggregate.totalReviews,
        };
      }),
    );

    // =========================================
    // RESPONSE
    // =========================================
    return {
      data: enriched,

      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================
  // GET DETAIL KIOSK
  // =========================
  async findOneBySlug(slugOrId: string) {
    const UUID_RE =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isUuid = UUID_RE.test(slugOrId);

    const baseWhere = {
      status: KioskApplicationStatus.APPROVED,
    };

    const app = await this.kioskAppRepo.findOne({
      where: isUuid
        ? [
            { id: slugOrId, ...baseWhere },
            { kiosk: { id: slugOrId }, ...baseWhere },
          ]
        : { slug: slugOrId, ...baseWhere },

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

      order: {
        kiosk: {
          pannellums: {
            order: 'ASC',
          },
        },
      },

      select: {
        id: true,
        created_at: true,
        updated_at: true,

        businessName: true,
        slug: true,
        businessDescription: true,
        products: true,
        openHour: true,
        closeHour: true,

        facebook: true,
        instagram: true,
        tiktok: true,

        logoUrl: true,

        productPhotos: {
          id: true,
          filePath: true,
          caption: true,
          order: true,
        },

        user: {
          id: true,
          name: true,
          phone: true,
        },

        kiosk: {
          id: true,
          created_at: true,
          updated_at: true,

          code: true,
          sequence: true,
          displayName: true,
          status: true,

          geometry: true,

          // ================= PANNELLUMS =================
          pannellums: {
            id: true,
            filePath: true,
            label: true,
            order: true,
            haov: true,
            vaov: true,
            voffset: true,
          },

          zone: {
            id: true,
            created_at: true,
            updated_at: true,

            name: true,
            code: true,
            description: true,

            geom: true,

            location: {
              id: true,
              name: true,
              geom: true,
            },
          },
        },
      },
    });

    // =========================================
    // VALIDATION
    // =========================================
    if (!app) {
      throw new NotFoundException('Kiosk not found');
    }

    // =========================================
    // TRANSFORM
    // =========================================
    const transformed = this.kioskTransformer.toDetail(app);

    // =========================================
    // REVIEW AGGREGATE
    // =========================================
    const aggregate = app.kiosk?.id 
      ? await this.reviewService.getAggregate(app.kiosk.id)
      : { averageRating: 0, totalReviews: 0 };

    // =========================================
    // RESPONSE
    // =========================================
    return {
      ...transformed,

      averageRating: aggregate.averageRating,

      totalReviews: aggregate.totalReviews,
    };
  }

  // =========================
  // GET MAP DATA
  // =========================
  async findMapData() {
    const data = await this.kioskAppRepo.find({
      where: {
        status: KioskApplicationStatus.APPROVED,
      },

      relations: { kiosk: true },

      select: {
        id: true,

        businessName: true,
        logoUrl: true,

        kiosk: {
          id: true,
          geometry: true,
        },
      },
    });

    const transformed = this.kioskTransformer.toMap(data);

    return await Promise.all(
      transformed.map(async (item) => {
        const kioskId = item.kioskId;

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

          averageRating: aggregate.averageRating,
          totalReviews: aggregate.totalReviews,
        };
      }),
    );
  }

  // =========================
  // VERIFY KIOSK BY CODE
  // =========================
  async verifyByCode(code: string) {
    const app = await this.kioskAppRepo.findOne({
      where: {
        kiosk: {
          code,
        },

        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        user: true,

        kiosk: {
          zone: {
            location: true,
          },
        },

        category: true,

        productPhotos: true,
      },

      order: {
        approvedAt: 'DESC',
      },
    });

    if (!app) {
      throw new NotFoundException(
        'Kios tidak ditemukan atau belum terverifikasi',
      );
    }

    if (!app.kiosk) {
      throw new NotFoundException('Data kios tidak ditemukan');
    }

    return {
      verified: true,

      verificationStatus: 'VERIFIED',

      approvedAt: app.approvedAt,

      owner: {
        name: app.user?.name || '-',
      },

      business: {
        name: app.businessName,

        category: app.category?.name || null,

        products: app.products || null,
      },

      kiosk: {
        id: app.kiosk.id,

        code: app.kiosk.code,

        displayName: app.kiosk.displayName || app.businessName,

        status: app.kiosk.status,

        geometry: app.kiosk.geometry,

        zone: {
          id: app.kiosk.zone?.id,

          name: app.kiosk.zone?.name,

          geom: app.kiosk.zone?.geom,

          location: {
            id: app.kiosk.zone?.location?.id,

            name: app.kiosk.zone?.location?.name,

            geom: app.kiosk.zone?.location?.geom,
          },
        },
      },

      productPhotos:
        app.productPhotos?.map((photo) => ({
          id: photo.id,

          filePath: photo.filePath,

          caption: photo.caption,
        })) || [],
    };
  }
}
