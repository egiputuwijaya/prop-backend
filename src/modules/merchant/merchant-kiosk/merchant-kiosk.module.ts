import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { MerchantKioskService } from './services/merchant-kiosk.service';
import { MerchantKioskController } from './controllers/merchant-kiosk.controller';
import { KioskDeletionService } from './services/kiosk-deletion.service';
import { KioskDeletionController } from './controllers/kiosk-deletion.controller';
import { KioskDeletionRequest } from './entities/kiosk-deletion-request.entity';

import { KioskApplication } from 'src/modules/merchant/merchants/entities/kiosk-application.entity';
import { ProductPhoto } from 'src/modules/merchant/merchants/entities/product-photo.entity';
import { Kiosk } from '../kiosks/entities/kiosk.entity';
import { CommonModule } from 'src/common/common.module';
import { ZoneCategory } from '../kiosks/entities/zone-category.entity';
import { MerchantProfile } from '../merchants/entities/merchant-profile.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      KioskApplication,
      ProductPhoto,
      Kiosk,
      KioskDeletionRequest,
      ZoneCategory,
      MerchantProfile,
    ]),
    CommonModule,
  ],
  controllers: [MerchantKioskController, KioskDeletionController],
  providers: [MerchantKioskService, KioskDeletionService],
})
export class MerchantKioskModule {}
