import { Controller, Get, Param, Query } from '@nestjs/common';

import { PublicKioskService } from '../services/public-kiosk.service';

import { PaginationQueryDto } from '../dto/pagination-query.dto';

@Controller('public/kiosks')
export class PublicKioskController {
  constructor(private readonly publicKioskService: PublicKioskService) {}

  // =========================
  // HOMEPAGE DATA
  // =========================
  @Get('home')
  getHomepageData() {
    return this.publicKioskService.getHomepageData();
  }

  // =========================
  // GET ALL KIOSKS
  // =========================
  @Get()
  getAllKiosks(@Query() dto: PaginationQueryDto) {
    return this.publicKioskService.findAll(dto);
  }

  // =========================
  // GET MAP DATA
  // =========================
  @Get('map')
  getMapData() {
    return this.publicKioskService.findMapData();
  }

  // =========================
  // VERIFY KIOSK
  // =========================
  @Get('verify/:code')
  verifyKiosk(@Param('code') code: string) {
    return this.publicKioskService.verifyByCode(code);
  }

  // =========================
  // GET KIOSK DETAIL
  // =========================
  @Get(':slug')
  getKioskDetail(@Param('slug') slug: string) {
    return this.publicKioskService.findOneBySlug(slug);
  }
}
