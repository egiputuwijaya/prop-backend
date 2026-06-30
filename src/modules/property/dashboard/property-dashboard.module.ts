import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Location } from '../property/entities/location.entity';
import { Zone } from '../property/entities/zone.entity';
import { Property } from '../property/entities/property.entity';
import { PropertyUser } from '../auth/entities/property-user.entity';
import { PropertyApplication } from '../property-owner/entities/property-application.entity';
import { PropertyOwner } from '../property-owner/entities/property-owner.entity';
import { PropertyReview } from '../review/entities/property-review.entity';
import { PropertyDeletionRequest } from '../property-owner/entities/property-deletion-request.entity';

import { PropertyDashboardAdminController } from './controllers/property-dashboard-admin.controller';
import { PropertyDashboardOwnerController } from './controllers/property-dashboard-owner.controller';
import { PropertyDashboardService } from './services/property-dashboard.service';
import { PropertyRolesGuard } from '../auth/guards/property-roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        Location,
        Zone,
        Property,
        PropertyUser,
        PropertyApplication,
        PropertyOwner,
        PropertyReview,
        PropertyDeletionRequest,
      ],
      'property',
    ),
  ],
  controllers: [
    PropertyDashboardAdminController,
    PropertyDashboardOwnerController,
  ],
  providers: [PropertyDashboardService, PropertyRolesGuard],
})
export class PropertyDashboardModule {}
