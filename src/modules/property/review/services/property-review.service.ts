import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PropertyReview } from '../entities/property-review.entity';
import { Property } from '../../property/entities/property.entity';
import { CreatePropertyReviewDto } from '../dto/create-property-review.dto';
import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';

type CurrentUser = { id: string };

const REVIEW_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  profilePhoto: true,
} as const;

@Injectable()
export class PropertyReviewService {
  constructor(
    @InjectRepository(PropertyReview, 'property')
    private readonly reviewRepo: Repository<PropertyReview>,

    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,
  ) {}

  // =========================================
  // CREATE / UPDATE REVIEW (PUBLIC)
  // =========================================
  async createOrUpdate(
    user: CurrentUser,
    propertyId: string,
    dto: CreatePropertyReviewDto,
  ) {
    if (dto.rating % 0.5 !== 0) {
      throw new BadRequestException('Rating harus kelipatan 0.5');
    }

    const property = await this.propertyRepo.findOne({
      where: { id: propertyId },
    });
    if (!property || property.status !== PropertyStatusEnum.APPROVED) {
      throw new NotFoundException('Property tidak ditemukan');
    }

    // Tidak boleh review property sendiri.
    if (property.ownerId && property.ownerId === user.id) {
      throw new ForbiddenException('Anda tidak bisa mereview property sendiri');
    }

    const existing = await this.reviewRepo.findOne({
      where: { user_id: user.id, property_id: propertyId },
    });

    if (existing) {
      existing.rating = dto.rating;
      existing.comment = dto.comment;
      return this.reviewRepo.save(existing);
    }

    const review = this.reviewRepo.create({
      user: { id: user.id } as any,
      property: { id: propertyId } as any,
      user_id: user.id,
      property_id: propertyId,
      rating: dto.rating,
      comment: dto.comment,
    });
    return this.reviewRepo.save(review);
  }

  // =========================================
  // LIST REVIEW PER PROPERTY (PUBLIC)
  // =========================================
  async findByProperty(propertyId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await this.reviewRepo.findAndCount({
      where: { property_id: propertyId },
      relations: { user: true },
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,
        user_id: true,
        user: REVIEW_USER_SELECT,
      },
      order: { created_at: 'DESC' },
      skip,
      take: limit,
    });

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // =========================================
  // REVIEW SAYA (PUBLIC) — untuk prefill edit
  // =========================================
  async findMyReview(user: CurrentUser, propertyId: string) {
    return this.reviewRepo.findOne({
      where: { user_id: user.id, property_id: propertyId },
    });
  }

  // =========================================
  // HAPUS REVIEW SENDIRI (PUBLIC)
  // =========================================
  async deleteMyReview(user: CurrentUser, reviewId: string) {
    const review = await this.reviewRepo.findOne({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review tidak ditemukan');
    if (review.user_id !== user.id) {
      throw new ForbiddenException('Hanya bisa menghapus review sendiri');
    }
    await this.reviewRepo.remove(review);
    return { message: 'Review Anda telah dihapus' };
  }

  // =========================================
  // AGGREGATE (AVG + COUNT)
  // =========================================
  async getAggregate(propertyId: string) {
    const result = await this.reviewRepo
      .createQueryBuilder('review')
      .select('AVG(review.rating)', 'average')
      .addSelect('COUNT(review.id)', 'count')
      .where('review.property_id = :propertyId', { propertyId })
      .getRawOne();

    return {
      averageRating: Number(result.average) || 0,
      totalReviews: Number(result.count) || 0,
    };
  }

  // =========================================
  // OWNER MELIHAT REVIEW PROPERTY-NYA (tanpa balas)
  // =========================================
  async getOwnerPropertyReviews(user: CurrentUser, propertyId: string) {
    const property = await this.propertyRepo.findOne({
      where: { id: propertyId },
    });
    if (!property) throw new NotFoundException('Property tidak ditemukan');
    if (property.ownerId !== user.id) {
      throw new ForbiddenException('Anda bukan pemilik property ini');
    }

    return this.reviewRepo.find({
      where: { property_id: propertyId },
      relations: { user: true },
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,
        user: REVIEW_USER_SELECT,
      },
      order: { created_at: 'DESC' },
    });
  }

  // =========================================
  // ADMIN
  // =========================================
  async delete(id: string) {
    const review = await this.reviewRepo.findOne({ where: { id } });
    if (!review) throw new NotFoundException('Review tidak ditemukan');
    await this.reviewRepo.remove(review);
    return { message: 'Review berhasil dihapus' };
  }

  async findAll() {
    return this.reviewRepo.find({
      relations: { user: true, property: true },
      select: {
        id: true,
        rating: true,
        comment: true,
        created_at: true,
        user: REVIEW_USER_SELECT,
        property: { id: true, title: true, displayName: true, code: true },
      },
      order: { created_at: 'DESC' },
    });
  }
}
