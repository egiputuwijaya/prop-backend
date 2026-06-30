import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PropertyOwner } from './entities/property-owner.entity';
import { PropertyUser } from '../auth/entities/property-user.entity';
import { PropertyApplication } from './entities/property-application.entity';
import { Property } from '../property/entities/property.entity';
import { Zone } from '../property/entities/zone.entity';
import { Location } from '../property/entities/location.entity';
import { PropertyPhoto } from '../property/entities/property-photo.entity';
import { PropertyPayment } from '../property/entities/property-payment.entity';
import { PropertyOrder } from '../property/entities/property-order.entity';
import { PropertyDeletionRequest } from './entities/property-deletion-request.entity';

import { CommonModule } from 'src/common/common.module';

import { PropertyOwnerApplicationController } from './controllers/property-owner-application.controller';
import { PropertyOwnerVerificationController } from './controllers/property-owner-verification.controller';
import { PropertyOwnerFileController } from './controllers/property-owner-file.controller';
import { PropertyApplicationController } from './controllers/property-application.controller';
import { PropertyApplicationAdminController } from './controllers/property-application-admin.controller';
import { OwnerPropertyController } from './controllers/owner-property.controller';
import { PropertyOrderController } from './controllers/property-order.controller';
import { PropertyDeletionAdminController } from './controllers/property-deletion-admin.controller';

import { PropertyOwnerApplicationService } from './services/property-owner-application.service';
import { PropertyOwnerVerificationService } from './services/property-owner-verification.service';
import { PropertyApplicationService } from './services/property-application.service';
import { OwnerPropertyService } from './services/owner-property.service';
import { PropertyOrderService } from './services/property-order.service';
import { PropertyDeletionService } from './services/property-deletion.service';

import { PropertyRolesGuard } from '../auth/guards/property-roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        PropertyOwner,
        PropertyUser,
        PropertyApplication,
        Property,
        Zone,
        Location,
        PropertyPhoto,
        PropertyPayment,
        PropertyOrder,
        PropertyDeletionRequest,
      ],
      'property',
    ),
    CommonModule,
  ],
  controllers: [
    PropertyOwnerApplicationController,
    PropertyOwnerVerificationController,
    PropertyOwnerFileController,
    PropertyApplicationController,
    PropertyApplicationAdminController,
    OwnerPropertyController,
    PropertyOrderController,
    PropertyDeletionAdminController,
  ],
  providers: [
    PropertyOwnerApplicationService,
    PropertyOwnerVerificationService,
    PropertyApplicationService,
    OwnerPropertyService,
    PropertyOrderService,
    PropertyDeletionService,
    PropertyRolesGuard,
  ],
})
export class PropertyOwnerModule {}
