import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { PropertyApplicationStatus } from 'src/common/enums/property/property-application-status.enum';

import { PropertyApplicationService } from '../services/property-application.service';
import { RejectPropertyApplicationDto } from '../dto/application/reject-property-application.dto';
import { AssignPropertyVerificationDto } from '../dto/application/assign-property-verification.dto';

@ApiTags('Property Application (Admin)')
@ApiBearerAuth()
@Controller('property/property-applications/admin')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
@PropertyRoles(PropertyRoleEnum.ADMIN)
export class PropertyApplicationAdminController {
  constructor(private readonly service: PropertyApplicationService) {}

  @Get()
  @ApiOperation({ summary: 'List pengajuan property (default: pending)' })
  list(@Query('status') status?: PropertyApplicationStatus) {
    return this.service.getApplications(status);
  }

  // ----- RIWAYAT (deklarasi sebelum :id agar 'history' tidak tertangkap param) -----
  @Get('history')
  @ApiOperation({ summary: 'Riwayat verifikasi property (disetujui + ditolak)' })
  history(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.service.getVerificationHistory(
      status,
      search,
      startDate,
      endDate,
    );
  }

  @Get('history/export/excel')
  @ApiOperation({ summary: 'Export Excel riwayat verifikasi property' })
  async exportHistoryExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const workbook = await this.service.exportHistoryExcel(
      status,
      search,
      startDate,
      endDate,
    );
    const date = new Date().toISOString().split('T')[0];
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="riwayat-verifikasi-property-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  @Get('history/export/pdf')
  @ApiOperation({ summary: 'Export PDF riwayat verifikasi property' })
  exportHistoryPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.service.exportHistoryPdfResponse(
      res,
      status,
      search,
      startDate,
      endDate,
    );
  }

  @Get(':id/export/pdf')
  @ApiOperation({ summary: 'Export PDF detail property verification' })
  exportDetailPdf(@Param('id') id: string, @Res() res: Response) {
    return this.service.exportDetailPdfResponse(res, id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail pengajuan property' })
  detail(@Param('id') id: string) {
    return this.service.getApplicationDetail(id);
  }

  @Get(':id/verification')
  @ApiOperation({
    summary: 'Detail verifikasi (pengajuan + property + pannellum + deteksi area)',
  })
  verification(@Param('id') id: string) {
    return this.service.getVerificationDetail(id);
  }

  @Get(':id/detect-area')
  @ApiOperation({
    summary: 'Deteksi lokasi & zona dari titik koordinat pengajuan',
  })
  detectArea(@Param('id') id: string) {
    return this.service.detectAreaForApplication(id);
  }

  @Patch(':id/assign')
  @ApiOperation({
    summary: 'Petakan zona + simpan polygon geolokasi (membuat property tertaut)',
  })
  assign(
    @Param('id') id: string,
    @Body() dto: AssignPropertyVerificationDto,
  ) {
    return this.service.assignVerification(id, dto);
  }

  @Post(':id/verify')
  @ApiOperation({
    summary: 'Verifikasi & publikasikan property',
  })
  verify(@Param('id') id: string) {
    return this.service.verify(id);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve pengajuan property' })
  approve(@Param('id') id: string) {
    return this.service.approve(id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject pengajuan property' })
  reject(@Param('id') id: string, @Body() dto: RejectPropertyApplicationDto) {
    return this.service.reject(id, dto);
  }
}
