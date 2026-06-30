import { Controller, Get, UseGuards, Req } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
} from '@nestjs/swagger';

import { MerchantDashboardService } from '../services/merchant-dashboard.service';

import { JwtAuthGuard } from 'src/common/guards/jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { MerchantOnly } from 'src/common/decorators/merchant-only.decorator';

@ApiTags('Dashboard Merchant')
@Controller('dashboard/merchant')
@MerchantOnly()
@ApiBearerAuth()
export class DashboardMerchantController {
  constructor(private readonly dashboardService: MerchantDashboardService) {}

  @Get()
  @ApiOperation({ summary: 'Get Dashboard Stats (MERCHANT)' })
  @ApiResponse({
    status: 200,
    description: 'Merchant dashboard retrieved successfully',
  })
  async getDashboard(@Req() req: any) {
    const userId = req.user.id;

    const data = await this.dashboardService.getMerchantStats(userId);

    return {
      message: 'Merchant dashboard fetched successfully',
      data,
    };
  }
}
