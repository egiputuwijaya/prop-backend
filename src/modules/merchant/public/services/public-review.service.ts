import { Injectable } from '@nestjs/common';

import { ReviewService } from 'src/modules/merchant/reviews/services/review.service';

import { ReviewTransformer } from '../transformers/review.transformer';

@Injectable()
export class PublicReviewService {
  constructor(
    private readonly reviewService: ReviewService,

    private readonly reviewTransformer: ReviewTransformer,
  ) {}

  // =========================================
  // GET REVIEWS BY KIOSK
  // =========================================
  async findByKiosk(kioskId: string, page: number = 1, limit: number = 10) {
    const result = await this.reviewService.findByKiosk(kioskId, page, limit);

    return {
      data: this.reviewTransformer.toList(result.data),

      meta: result.meta,
    };
  }

  // =========================================
  // GET REVIEW AGGREGATE
  // =========================================
  async getAggregate(kioskId: string) {
    return await this.reviewService.getAggregate(kioskId);
  }
}
