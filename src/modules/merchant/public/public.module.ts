import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { KioskApplication } from 'src/modules/merchant/merchants/entities/kiosk-application.entity';

import { Review } from 'src/modules/merchant/reviews/entities/review.entity';

import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

import { PublicKioskController } from './controllers/public-kiosk.controller';
import { PublicReviewController } from './controllers/public-review.controller';
import { PublicSearchController } from './controllers/public-search.controller';

import { PublicKioskService } from './services/public-kiosk.service';
import { PublicReviewService } from './services/public-review.service';
import { PublicSearchService } from './services/public-search.service';

import { KioskTransformer } from './transformers/kiosk.transformer';
import { ReviewTransformer } from './transformers/review.transformer';

import { ReviewService } from 'src/modules/merchant/reviews/services/review.service';

@Module({
  imports: [TypeOrmModule.forFeature([KioskApplication, Review, Kiosk])],

  controllers: [
    PublicKioskController,
    PublicReviewController,
    PublicSearchController,
  ],

  providers: [
    PublicKioskService,
    PublicReviewService,
    PublicSearchService,

    ReviewService,

    KioskTransformer,
    ReviewTransformer,
  ],

  exports: [PublicKioskService, PublicReviewService, PublicSearchService],
})
export class PublicModule {}
