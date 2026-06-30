import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PropertyController } from './controllers/property.controller';
import { PropertyService } from './services/property.service';

import { Location } from './entities/location.entity';
import { Zone } from './entities/zone.entity';
import { Property } from './entities/property.entity';
import { ZoneCategory } from './entities/zone-category.entity';
import { ZoneCategoryRule } from './entities/zone-category-rule.entity';
import { PropertyPannellum } from './entities/property-pannellum.entity';

import { PannellumController } from './controllers/pannellum.controller';
import { PannellumService } from './services/pannellum.service';
import { MoilConverterService } from './moilcv/moil-converter.service';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        Location,
        Zone,
        Property,
        ZoneCategory,
        ZoneCategoryRule,
        PropertyPannellum,
      ],
      'property',
    ),
    CommonModule,
  ],
  controllers: [PropertyController, PannellumController],
  providers: [PropertyService, PannellumService, MoilConverterService],
  exports: [PropertyService],
})
export class PropertyManagementModule {}
