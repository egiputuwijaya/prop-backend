import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Review } from './entities/review.entity';
import { ReviewService } from './services/review.service';
import { ReviewController } from './controllers/review.controller';
import { Kiosk } from '../kiosks/entities/kiosk.entity';
import { KioskApplication } from '../merchants/entities/kiosk-application.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Review, Kiosk, KioskApplication])],
  controllers: [ReviewController],
  providers: [ReviewService],
  exports: [ReviewService], // optional (kalau nanti mau dipakai module lain)
})
export class ReviewsModule {}
