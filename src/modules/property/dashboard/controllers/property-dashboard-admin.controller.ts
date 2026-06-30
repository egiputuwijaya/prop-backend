import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

import { PropertyDashboardService } from '../services/property-dashboard.service';

@ApiTags('Property Dashboard (Admin)')
@ApiBearerAuth()
@Controller('property/dashboard/admin')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
@PropertyRoles(PropertyRoleEnum.ADMIN)
export class PropertyDashboardAdminController {
  constructor(private readonly service: PropertyDashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Statistik kartu dashboard property' })
  stats() {
    return this.service.getStats();
  }

  @Get('application-trend')
  @ApiOperation({ summary: 'Tren pengajuan property per hari (14 hari)' })
  applicationTrend() {
    return this.service.getApplicationTrend();
  }

  @Get('application-status')
  @ApiOperation({ summary: 'Distribusi status pengajuan property' })
  applicationStatus() {
    return this.service.getApplicationStatus();
  }

  @Get('owner-growth')
  @ApiOperation({ summary: 'Pertumbuhan property owner per bulan (12 bulan)' })
  ownerGrowth() {
    return this.service.getOwnerGrowth();
  }

  @Get('review-rating')
  @ApiOperation({ summary: 'Distribusi rating review' })
  reviewRating() {
    return this.service.getReviewRatingDistribution();
  }

  @Get('property-per-zone')
  @ApiOperation({ summary: 'Jumlah property per zona' })
  propertyPerZone() {
    return this.service.getPropertyPerZone();
  }

  @Get('user-distribution')
  @ApiOperation({ summary: 'Distribusi user (owner vs publik)' })
  userDistribution() {
    return this.service.getUserDistribution();
  }

  @Get('recent-activities')
  @ApiOperation({ summary: 'Aktivitas terbaru admin (maks 3)' })
  recentActivities() {
    return this.service.getRecentActivities();
  }

  @Get('top-rated-properties')
  @ApiOperation({ summary: 'Property dengan rating tertinggi (top 5)' })
  topRatedProperties() {
    return this.service.getTopRatedProperties();
  }
}
