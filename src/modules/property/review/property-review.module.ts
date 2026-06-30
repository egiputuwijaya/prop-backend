import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PropertyReview } from './entities/property-review.entity';
import { Property } from '../property/entities/property.entity';

import { PropertyReviewController } from './controllers/property-review.controller';
import { PropertyReviewService } from './services/property-review.service';
import { PropertyRolesGuard } from '../auth/guards/property-roles.guard';

@Module({
  imports: [TypeOrmModule.forFeature([PropertyReview, Property], 'property')],
  controllers: [PropertyReviewController],
  providers: [PropertyReviewService, PropertyRolesGuard],
})
export class PropertyReviewModule {}
