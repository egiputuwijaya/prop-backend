import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Review } from '../entities/review.entity';
import { CreateReviewDto } from '../dto/create-review.dto';
import { User } from 'src/modules/merchant/auth/entities/user.entity';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';
import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,

    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,
    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,
  ) {}

  // =========================================
  // CREATE OR UPDATE REVIEW
  // =========================================
  async createOrUpdate(user: User, kioskId: string, dto: CreateReviewDto) {
    // 🔒 validasi rating step 0.5
    if (dto.rating % 0.5 !== 0) {
      throw new BadRequestException('Rating must be in increments of 0.5');
    }

    // 🔍 cek kiosk ada atau tidak
    const kiosk = await this.kioskRepo.findOne({
      where: { id: kioskId },
    });

    if (!kiosk) {
      throw new NotFoundException('Kiosk not found');
    }

    // =====================================
    // CHECK OWNERSHIP
    // =====================================

    const ownKiosk = await this.kioskAppRepo.findOne({
      where: {
        kiosk: { id: kioskId },

        user: { id: user.id },

        status: KioskApplicationStatus.APPROVED,
      },
    });

    if (ownKiosk) {
      throw new ForbiddenException('Kamu tidak bisa review Kios Sendiri');
    }

    // 🔍 cek apakah user sudah pernah review
    const existing = await this.reviewRepo.findOne({
      where: {
        user_id: user.id,
        kiosk_id: kioskId,
      },
    });

    // =====================================
    // UPDATE
    // =====================================
    if (existing) {
      existing.rating = dto.rating;
      existing.comment = dto.comment;

      return await this.reviewRepo.save(existing);
    }

    // =====================================
    // CREATE
    // =====================================
    const review = this.reviewRepo.create({
      user,
      kiosk,
      user_id: user.id,
      kiosk_id: kioskId,
      rating: dto.rating,
      comment: dto.comment,
    });

    return await this.reviewRepo.save(review);
  }

  // =========================================
  // GET REVIEWS BY KIOSK (PUBLIC)
  // =========================================
  async findByKiosk(kioskId: string, page: number = 1, limit: number = 10) {
    // =========================================
    // PAGINATION
    // =========================================
    const skip = (page - 1) * limit;

    // =========================================
    // QUERY
    // =========================================
    const [data, total] = await this.reviewRepo.findAndCount({
      where: {
        kiosk_id: kioskId,
      },

      relations: { user: true },

      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,

        user: {
          id: true,
          name: true,
          email: true,
          profilePhoto: true,
        },
      },

      order: {
        created_at: 'DESC',
      },

      skip,
      take: limit,
    });

    // =========================================
    // RESPONSE
    // =========================================
    return {
      data,

      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // =========================================
  // GET MY REVIEW (PUBLIC)
  // =========================================
  async findMyReview(user: User, kioskId: string) {
    return await this.reviewRepo.findOne({
      where: {
        user_id: user.id,
        kiosk_id: kioskId,
      },
    });
  }

  // =========================================
  // DELETE REVIEW (ADMIN)
  // =========================================
  async delete(id: string) {
    const review = await this.reviewRepo.findOne({
      where: { id },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    await this.reviewRepo.remove(review);

    return { message: 'Review deleted successfully' };
  }

  // =========================================
  // GET AGGREGATE (AVG + COUNT)
  // =========================================
  async getAggregate(kioskId: string) {
    const result = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.kiosk_id = :kioskId', { kioskId })
      .getRawOne();

    return {
      averageRating: Number(result.average) || 0,
      totalReviews: Number(result.count) || 0,
    };
  }

  // =========================================
  // MENGAMBIL REVIEW BERDASARKAN KIOS YANG DIMILIKI
  // =========================================
  async getMerchantKioskReviews(user: User, kioskId: string) {
    // 🔍 cek ownership via kiosk application
    const app = await this.kioskAppRepo.findOne({
      where: {
        kiosk: { id: kioskId },
        user: { id: user.id },
        status: KioskApplicationStatus.APPROVED,
      },

      relations: { kiosk: true },
    });

    if (!app) {
      throw new ForbiddenException('You are not allowed to access this kiosk');
    }

    // 📋 ambil reviews (🔥 FIX DI SINI)
    return await this.reviewRepo.find({
      where: { kiosk_id: kioskId },

      relations: { user: true },

      // 🔥 BATASI FIELD YANG DIKIRIM
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,

        user: {
          id: true,
          name: true,
          email: true,
          profilePhoto: true,
        },
      },

      order: { created_at: 'DESC' },
    });
  }

  // =========================================
  // GET AGGREGATE (AVG + COUNT)
  // =========================================

  async deleteMyReview(user: User, reviewId: string) {
    const review = await this.reviewRepo.findOne({
      where: { id: reviewId },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    // 🔒 hanya boleh hapus miliknya sendiri
    if (review.user_id !== user.id) {
      throw new ForbiddenException('You can only delete your own review');
    }

    await this.reviewRepo.remove(review);

    return { message: 'Your review has been deleted' };
  }

  // =========================================
  // GET ALL REVIEWS (ADMIN)
  // =========================================
  async findAll() {
    return await this.reviewRepo.find({
      relations: {
        user: true,
        kiosk: true,
      },

      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,

        user: {
          id: true,
          name: true,
          email: true,
          profilePhoto: true,
        },

        kiosk: {
          id: true,
          displayName: true,
        },
      },

      order: {
        created_at: 'DESC',
      },
    });
  }
}
