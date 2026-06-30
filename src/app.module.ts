import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  merchantDatabaseConfig,
  propertyDatabaseConfig,
} from './config/database.config';
import { AuthModule as MerchantAuthModule } from './modules/merchant/auth/auth.module';
import { AuthModule as PropertyAuthModule } from './modules/property/auth/auth.module';
import { KiosksModule } from './modules/merchant/kiosks/kiosks.module';
import { ConfigModule } from '@nestjs/config';
import { DashboardModule } from './modules/merchant/dashboard/dashboard.module';
import { MerchantModule } from './modules/merchant/merchants/merchants.module';
import { ScheduleModule } from '@nestjs/schedule';
import { UsersModule } from './modules/merchant/users/users.module';
import { MerchantKioskModule } from './modules/merchant/merchant-kiosk/merchant-kiosk.module';
import { ReviewsModule } from './modules/merchant/reviews/reviews.module';
import { PublicModule } from './modules/merchant/public/public.module';
import { TestimonialsModule } from './modules/merchant/testimonials/testimonials.module';
import { PropertyOwnerModule } from './modules/property/property-owner/property-owner.module';
import { PropertyManagementModule } from './modules/property/property/property.module';
import { PropertyReviewModule } from './modules/property/review/property-review.module';
import { PropertyUsersModule } from './modules/property/users/property-users.module';
import { PropertyDashboardModule } from './modules/property/dashboard/property-dashboard.module';
import { PropertyTestimonialModule } from './modules/property/testimonials/property-testimonial.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forRoot(merchantDatabaseConfig),

    TypeOrmModule.forRoot(propertyDatabaseConfig),

    ScheduleModule.forRoot(),

    // =========================
    // MERCHANT HUB
    // =========================
    MerchantAuthModule,
    MerchantModule,
    KiosksModule,
    DashboardModule,
    UsersModule,
    MerchantKioskModule,
    ReviewsModule,
    PublicModule,
    TestimonialsModule,

    // =========================
    // MERCHANT HUB
    // =========================
    PropertyAuthModule,
    PropertyOwnerModule,
    PropertyManagementModule,
    PropertyReviewModule,
    PropertyUsersModule,
    PropertyDashboardModule,
    PropertyTestimonialModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
