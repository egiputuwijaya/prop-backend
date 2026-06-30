import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { KiosksController } from './controllers/kiosks.controller';
import { KiosksService } from './services/kiosks.service';

import { Location } from './entities/location.entity';
import { Zone } from './entities/zone.entity';
import { Kiosk } from './entities/kiosk.entity';

import { ZoneCategoryRule } from './entities/zone-category-rule.entity';
import { ZoneCategory } from './entities/zone-category.entity';
import { PannellumController } from './controllers/pannellum.controller';
import { PannellumService } from './services/pannellum.service';
import { MoilConverterService } from './moilcv/moil-converter.service';
import { KioskPannellum } from './entities/kiosk-pannellum.entity';
import { KioskApplication } from '../merchants/entities/kiosk-application.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Location,
      Zone,
      Kiosk,
      ZoneCategoryRule,
      KioskPannellum,
      KioskApplication,
      ZoneCategory,
    ]),
  ],
  controllers: [KiosksController, PannellumController],
  providers: [KiosksService, PannellumService, MoilConverterService],
  exports: [KiosksService],
})
export class KiosksModule {}
