import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyOwnerActiveGuard } from '../../auth/guards/property-owner-active.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

import { PropertyDashboardService } from '../services/property-dashboard.service';

@ApiTags('Property Dashboard (Owner)')
@ApiBearerAuth()
@Controller('property/dashboard/owner')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
@PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
export class PropertyDashboardOwnerController {
  constructor(private readonly service: PropertyDashboardService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Statistik kartu dashboard owner' })
  stats(@Req() req) {
    return this.service.getOwnerStats(req.user.id);
  }

  @Get('review-trend')
  @ApiOperation({ summary: 'Tren review seluruh property owner (14 hari)' })
  reviewTrend(@Req() req) {
    return this.service.getOwnerReviewTrend(req.user.id);
  }

  @Get('rating-distribution')
  @ApiOperation({ summary: 'Distribusi rating seluruh property owner' })
  ratingDistribution(@Req() req) {
    return this.service.getOwnerRatingDistribution(req.user.id);
  }

  @Get('review-per-property')
  @ApiOperation({ summary: 'Jumlah review per property' })
  reviewPerProperty(@Req() req) {
    return this.service.getOwnerReviewPerProperty(req.user.id);
  }

  @Get('recent-reviews')
  @ApiOperation({ summary: 'Review terbaru (maks 3)' })
  recentReviews(@Req() req) {
    return this.service.getOwnerRecentReviews(req.user.id);
  }

  @Get('recent-activities')
  @ApiOperation({ summary: 'Aktivitas terbaru owner (maks 3)' })
  recentActivities(@Req() req) {
    return this.service.getOwnerRecentActivities(req.user.id);
  }
}
