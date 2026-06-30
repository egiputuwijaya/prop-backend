import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MerchantService } from './services/merchant.service';
import { MerchantController } from './controllers/merchants.controller';
import { MerchantProfile } from './entities/merchant-profile.entity';
import { User } from '../auth/entities/user.entity';

import { CommonModule } from 'src/common/common.module';
import { DocumentsModule } from '../documents/documents.module';
import { KioskApplication } from './entities/kiosk-application.entity';
import { MerchantKioskApplicationsController } from './controllers/merchant-kiosk-applications.controller';
import { MerchantKioskApplicationsService } from './services/merchant-kiosk-applications.service';
import { ZoneCategory } from '../kiosks/entities/zone-category.entity';
import { Kiosk } from '../kiosks/entities/kiosk.entity';
import { ProductPhoto } from './entities/product-photo.entity';
import { KioskPannellum } from '../kiosks/entities/kiosk-pannellum.entity';
import { PannellumService } from '../kiosks/services/pannellum.service';
import { MoilConverterService } from '../kiosks/moilcv/moil-converter.service';
import { PannellumController } from '../kiosks/controllers/pannellum.controller';
import { MerchantProfileController } from './controllers/merchant-profile.controller';
import { MerchantProfileService } from './services/merchant-profile.service';
import { MerchantActiveGuard } from 'src/common/guards/merchant-active.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MerchantProfile,
      User,
      KioskApplication,
      ZoneCategory,
      ProductPhoto,
      KioskPannellum,
      Kiosk,
      KioskApplication,
      Kiosk,
    ]),

    CommonModule,
    DocumentsModule,
  ],
  controllers: [
    MerchantController,
    MerchantKioskApplicationsController,
    MerchantProfileController,
    PannellumController,
  ],
  providers: [
    MerchantService,
    MerchantKioskApplicationsService,
    MerchantProfileService,
    PannellumService,
    MoilConverterService,
    MerchantActiveGuard,
  ],
  exports: [MerchantService],
})
export class MerchantModule {}
