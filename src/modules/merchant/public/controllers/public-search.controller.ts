import { Controller, Get, Query } from '@nestjs/common';

import { PublicSearchService } from '../services/public-search.service';

import { GlobalSearchDto } from '../dto/global-search.dto';

@Controller('public/search')
export class PublicSearchController {
  constructor(private readonly publicSearchService: PublicSearchService) {}

  // =========================================
  // GLOBAL SEARCH
  // =========================================
  @Get()
  search(@Query() dto: GlobalSearchDto) {
    return this.publicSearchService.search(dto);
  }

  // =========================================
  // AVAILABLE ZONES
  // =========================================
  @Get('zones')
  getAvailableZones() {
    return this.publicSearchService.getAvailableZones();
  }

  // =========================================
  // EXPLORE METADATA
  // =========================================
  @Get('metadata')
  getExploreMetadata() {
    return this.publicSearchService.getExploreMetadata();
  }
}
