import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminDashboardService } from '../services/admin-dashboard.service';

import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiResponse,
  ApiQuery,
} from '@nestjs/swagger';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';

import { DashboardStatsDto } from '../dto/dashboard-stats.dto';
import { KiosPerZoneDto } from '../dto/kiosk-perzone.dto';

@ApiTags('Dashboard Admin')
@Controller('dashboard/admin')
@UseGuards(MerchantJwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN)
@ApiBearerAuth()
export class DashboardAdminController {
  constructor(private readonly dashboardService: AdminDashboardService) {}

  // =========================
  // AMBIL DASHBOARD ADMIN
  // =========================
  @Get('stats')
  @ApiOperation({ summary: 'Get Dashboard Stats (ADMIN)' })
  @ApiQuery({
    name: 'locationId',
    required: false,
    type: String,
    description: 'Filter berdasarkan lokasi',
    example: 'loc-123',
  })
  @ApiQuery({
    name: 'zoneId',
    required: false,
    type: String,
    description: 'Filter berdasarkan zona',
    example: 'zone-456',
  })
  @ApiResponse({
    status: 200,
    description: 'Dashboard stats retrieved successfully',
    type: DashboardStatsDto,
    schema: {
      example: {
        locations: 5,
        zones: 12,
        kios: 40,
        users: {
          total: 100,
          merchant: 30,
          public: 70,
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid query parameters',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  getStats(
    @Query('locationId') locationId?: string,
    @Query('zoneId') zoneId?: string,
  ): Promise<DashboardStatsDto> {
    return this.dashboardService.getAdminStats(locationId, zoneId);
  }

  // =========================
  // APPLICATION CHART
  // =========================
  @Get('application-chart')
  @ApiOperation({
    summary: 'Get Application Chart (ADMIN)',
    description: `
Mengambil statistik pengajuan kios 7 hari terakhir.

Digunakan untuk:
- Line chart
- Area chart
- Dashboard analytics
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Application chart retrieved successfully',
    schema: {
      example: [
        {
          date: '2026-05-01',
          total: 5,
        },
        {
          date: '2026-05-02',
          total: 8,
        },
      ],
    },
  })
  getApplicationChart() {
    return this.dashboardService.getAdminApplicationChart();
  }

  // =========================
  // APPLICATION STATUS
  // =========================
  @Get('application-status')
  @ApiOperation({
    summary: 'Get Application Status Statistics (ADMIN)',
    description: `
Mengambil distribusi status pengajuan kios.

Digunakan untuk:
- Pie chart
- Donut chart
- Status analytics
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Application status retrieved successfully',
    schema: {
      example: [
        {
          name: 'Pending',
          value: 10,
        },
        {
          name: 'Approved',
          value: 20,
        },
      ],
    },
  })
  getApplicationStatus() {
    return this.dashboardService.getAdminApplicationStatus();
  }

  // =========================
  // RECENT ACTIVITIES
  // =========================
  @Get('recent-activities')
  @ApiOperation({
    summary: 'Get Recent Activities (ADMIN)',
    description: `
Mengambil aktivitas terbaru dashboard admin.

Aktivitas meliputi:
- Pengajuan kios terbaru
- Review terbaru
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Recent activities retrieved successfully',
  })
  getRecentActivities() {
    return this.dashboardService.getAdminRecentActivities();
  }

  // =========================
  // REVIEW ANALYTICS
  // =========================
  @Get('review-analytics')
  @ApiOperation({
    summary: 'Get Review Analytics (ADMIN)',
    description: `
Mengambil statistik review seluruh kios.

Digunakan untuk:
- Rating analytics
- Review dashboard
- Customer satisfaction metrics
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Review analytics retrieved successfully',
  })
  getReviewAnalytics() {
    return this.dashboardService.getAdminReviewAnalytics();
  }

  // =========================
  // TOP RATED KIOS
  // =========================
  @Get('top-rated-kios')
  @ApiOperation({
    summary: 'Get Top Rated Kios (ADMIN)',
    description: `
Mengambil kios dengan rating terbaik.

Kriteria:
- Minimal 3 review
- Diurutkan berdasarkan rating tertinggi
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Top rated kios retrieved successfully',
  })
  getTopRatedKios() {
    return this.dashboardService.getAdminTopRatedKios();
  }

  // =========================
  // ZONE STATISTICS
  // =========================
  @Get('zone-statistics')
  @ApiOperation({
    summary: 'Get Zone Statistics (ADMIN)',
    description: `
Mengambil statistik jumlah kios per zona.
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Zone statistics retrieved successfully',
  })
  getZoneStatistics() {
    return this.dashboardService.getAdminZoneStatistics();
  }

  // =========================
  // MERCHANT GROWTH CHART
  // =========================
  @Get('merchant-growth-chart')
  @ApiOperation({
    summary: 'Get Merchant Growth Chart (ADMIN)',
    description: `
Mengambil pertumbuhan merchant selama 12 bulan terakhir.

Digunakan untuk:
- Growth analytics
- Merchant trend chart
`,
  })
  @ApiResponse({
    status: 200,
    description: 'Merchant growth chart retrieved successfully',
  })
  getMerchantGrowthChart() {
    return this.dashboardService.getAdminMerchantGrowthChart();
  }

  // =========================
  // AMBIL KIOS PER ZONA
  // =========================
  @Get('kios-per-zone')
  @ApiOperation({
    summary: 'Get Kios per Zone (ADMIN)',
    description: `
Mengambil jumlah kios per zona (biasanya untuk chart).

⚠️ Catatan:
- Field "value" berasal dari COUNT() database
- Bisa berupa string, frontend disarankan casting ke number

Filter behavior:
- Tanpa parameter → semua zona
- locationId → filter zona berdasarkan lokasi
- zoneId → filter zona tertentu
`,
  })
  @ApiQuery({
    name: 'locationId',
    required: false,
    type: String,
    example: 'loc-123',
  })
  @ApiQuery({
    name: 'zoneId',
    required: false,
    type: String,
    example: 'zone-456',
  })
  @ApiResponse({
    status: 200,
    description: 'Kios per zone retrieved successfully',
    type: KiosPerZoneDto,
    isArray: true,
    schema: {
      example: [
        { name: 'Zona A', value: '10' },
        { name: 'Zona B', value: '5' },
      ],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  getKiosPerZone(
    @Query('locationId') locationId?: string,
    @Query('zoneId') zoneId?: string,
  ) {
    return this.dashboardService.getAdminKiosPerZone(locationId, zoneId);
  }
}
