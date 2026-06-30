import { Module } from '@nestjs/common';
import { DashboardAdminController } from './controllers/dashboard-admin.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Location } from '../kiosks/entities/location.entity';
import { Zone } from '../kiosks/entities/zone.entity';
import { Kiosk } from '../kiosks/entities/kiosk.entity';
import { User } from '../auth/entities/user.entity';
import { Review } from '../reviews/entities/review.entity';
import { KioskApplication } from '../merchants/entities/kiosk-application.entity';
import { DashboardMerchantController } from './controllers/dashboard-merchant.controller';
import { AdminDashboardService } from './services/admin-dashboard.service';
import { MerchantDashboardService } from './services/merchant-dashboard.service';
import { MerchantProfile } from '../merchants/entities/merchant-profile.entity';
import { MerchantActiveGuard } from 'src/common/guards/merchant-active.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Location,
      Zone,
      Kiosk,
      User,
      Review,
      KioskApplication,
      MerchantProfile,
    ]),
  ],
  controllers: [DashboardAdminController, DashboardMerchantController],
  providers: [
    AdminDashboardService,
    MerchantDashboardService,
    MerchantActiveGuard,
  ],
})
export class DashboardModule {}
