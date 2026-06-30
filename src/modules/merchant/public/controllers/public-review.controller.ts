import { Controller, Get, Param } from '@nestjs/common';

import { PublicReviewService } from '../services/public-review.service';

@Controller('public/reviews')
export class PublicReviewController {
  constructor(private readonly publicReviewService: PublicReviewService) {}

  // =========================================
  // GET REVIEWS BY KIOSK
  // =========================================
  @Get('kiosk/:kioskId')
  getReviewsByKiosk(@Param('kioskId') kioskId: string) {
    return this.publicReviewService.findByKiosk(kioskId);
  }

  // =========================================
  // GET REVIEW AGGREGATE
  // =========================================
  @Get('kiosk/:kioskId/aggregate')
  getAggregate(@Param('kioskId') kioskId: string) {
    return this.publicReviewService.getAggregate(kioskId);
  }
}
