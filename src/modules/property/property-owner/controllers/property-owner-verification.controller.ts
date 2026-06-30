import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';

import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { PropertyOwnerVerificationStatus } from 'src/common/enums/property/property-owner-verification-status.enum';

import { PropertyOwnerVerificationService } from '../services/property-owner-verification.service';
import { RejectPropertyOwnerDto } from '../dto/application/reject-property-owner.dto';
import { SuspendOwnerDto } from '../dto/application/suspend-owner.dto';

@ApiTags('Property Owner Verification (Admin)')
@ApiBearerAuth()
@Controller('property/property-owner/admin')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
@PropertyRoles(PropertyRoleEnum.ADMIN)
export class PropertyOwnerVerificationController {
  constructor(
    private readonly verificationService: PropertyOwnerVerificationService,
  ) {}

  // =========================================================
  // ADMIN → LIST PENGAJUAN (default pending, filter ?status=)
  // =========================================================
  @Get('applications')
  @ApiOperation({ summary: 'List pengajuan property owner' })
  getApplications(@Query('status') status?: PropertyOwnerVerificationStatus) {
    return this.verificationService.getApplications(status);
  }

  // =========================================================
  // ADMIN → RIWAYAT VERIFIKASI (APPROVED + REJECTED)
  // Deklarasi sebelum applications/:id agar 'history' tidak tertangkap param.
  // =========================================================
  @Get('applications/history')
  @ApiOperation({ summary: 'Riwayat verifikasi property owner' })
  getVerificationHistory(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.verificationService.getVerificationHistory(
      status,
      search,
      startDate,
      endDate,
    );
  }

  @Get('applications/history/export/excel')
  @ApiOperation({ summary: 'Export Excel riwayat verifikasi property owner' })
  async exportHistoryExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const workbook = await this.verificationService.exportHistoryExcel(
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
      `attachment; filename="riwayat-verifikasi-owner-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  @Get('applications/history/export/pdf')
  @ApiOperation({ summary: 'Export PDF riwayat verifikasi property owner' })
  async exportHistoryPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const buffer = await this.verificationService.exportHistoryPdf(
      status,
      search,
      startDate,
      endDate,
    );
    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="riwayat-verifikasi-owner-${date}.pdf"`,
    );
    res.end(buffer);
  }

  // =========================================================
  // ADMIN -> EXPORT SURAT PERSETUJUAN PENGAJUAN (SINGLE PDF)
  // =========================================================
  @Get('applications/:id/export/pdf')
  @ApiOperation({ summary: 'Export Surat Persetujuan Property Owner (PDF)' })
  async exportSingleApplicationPdf(
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    return this.verificationService.exportSingleApplicationPdf(id, res);
  }

  // =========================================================
  // ADMIN → DETAIL PENGAJUAN
  // =========================================================
  @Get('applications/:id')
  @ApiOperation({ summary: 'Detail pengajuan property owner' })
  getApplicationDetail(@Param('id') id: string) {
    return this.verificationService.getApplicationDetail(id);
  }

  // =========================================================
  // ADMIN → APPROVE PENGAJUAN
  // =========================================================
  @Patch('applications/:id/approve')
  @ApiOperation({ summary: 'Approve pengajuan property owner' })
  approve(@Param('id') id: string, @Req() req) {
    return this.verificationService.approve(id, req.user.id);
  }

  // =========================================================
  // ADMIN → REJECT PENGAJUAN
  // =========================================================
  @Patch('applications/:id/reject')
  @ApiOperation({ summary: 'Reject pengajuan property owner' })
  reject(@Param('id') id: string, @Body() dto: RejectPropertyOwnerDto) {
    return this.verificationService.reject(id, dto);
  }

  // =========================================================
  // ADMIN → KELOLA SUSPEND PROPERTY OWNER
  // =========================================================
  @Get('owners')
  @ApiOperation({ summary: 'List property owner + status suspend' })
  listOwners(
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.verificationService.listOwners(status, search);
  }

  // ----- EXPORT (deklarasi sebelum rute :id agar tidak tertangkap param) -----
  @Get('owners/export/excel')
  @ApiOperation({ summary: 'Export Excel seluruh property owner' })
  async exportOwnersExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const workbook = await this.verificationService.exportOwnersExcel(
      status,
      search,
    );
    const date = new Date().toISOString().split('T')[0];
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="property-owner-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  @Get('owners/export/pdf')
  @ApiOperation({ summary: 'Export PDF seluruh property owner' })
  async exportOwnersPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.verificationService.exportOwnersPdf(
      status,
      search,
    );
    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="property-owner-${date}.pdf"`,
    );
    res.end(buffer);
  }

  @Get('owners/:id/detail')
  @ApiOperation({ summary: 'Detail property owner' })
  getOwnerDetail(@Param('id') id: string) {
    return this.verificationService.getOwnerDetail(id);
  }

  @Get('owners/:id/pdf')
  @ApiOperation({ summary: 'Export PDF detail satu property owner' })
  exportOwnerPdf(@Param('id') id: string, @Res() res: Response) {
    return this.verificationService.exportOwnerPdf(id, res);
  }

  @Patch('owners/:userId/suspend')
  @ApiOperation({ summary: 'Suspend role property owner' })
  suspendOwner(@Param('userId') userId: string, @Body() dto: SuspendOwnerDto) {
    return this.verificationService.suspendOwner(userId, dto.reason);
  }

  @Patch('owners/:userId/unsuspend')
  @ApiOperation({ summary: 'Buka suspend role property owner' })
  unsuspendOwner(@Param('userId') userId: string) {
    return this.verificationService.unsuspendOwner(userId);
  }
}
