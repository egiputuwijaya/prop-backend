import { Controller, Get, Param } from '@nestjs/common';
import { PublicService } from '../services/public.service';

@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  // =========================
  // LANDING STATS (PUBLIC)
  // =========================
  @Get('landing-stats')
  getLandingStats() {
    return this.publicService.getLandingStats();
  }

  // =========================
  // LIST KIOS (PUBLIC)
  // =========================
  @Get('kiosks')
  findAll() {
    return this.publicService.findAllKiosks();
  }

  // =========================
  // DETAIL KIOS
  // =========================
  @Get('kiosks/:id')
  findOne(@Param('id') id: string) {
    return this.publicService.findOneKiosk(id);
  }
}
