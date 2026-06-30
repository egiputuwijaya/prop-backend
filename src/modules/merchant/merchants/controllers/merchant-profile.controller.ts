import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  Query,
  Res,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MerchantProfileService } from '../services/merchant-profile.service';

import { ApplyMerchantDto } from '../dto/apply-merchant.dto';
import { RejectMerchantDto } from '../dto/reject-merchant.dto';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';

import { Roles } from 'src/common/decorators/roles.decorator';

import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { SuspendMerchantDto } from '../dto/suspend-merchant.dto';
import { MerchantAccessStatusEnum } from 'src/common/enums/merchant/merchant-access-status.enum';

import type { Response } from 'express';

@ApiTags('Merchant Profile')
@Controller('merchant-profile')
export class MerchantProfileController {
  constructor(
    private readonly merchantProfileService: MerchantProfileService,
  ) {}

  // =========================================================
  // PUBLIC → APPLY MERCHANT
  // =========================================================
  @Post('apply')
  @UseGuards(MerchantJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Apply menjadi merchant',
  })
  applyMerchant(@Req() req, @Body() dto: ApplyMerchantDto) {
    return this.merchantProfileService.applyMerchant(req.user.id, dto);
  }

  // =========================================================
  // PUBLIC → GET MY PROFILE
  // =========================================================
  @Get('me')
  @UseGuards(MerchantJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get merchant profile saya',
  })
  getMyProfile(@Req() req) {
    return this.merchantProfileService.getMyProfile(req.user.id);
  }

  // =========================================================
  // ADMIN → GET PENDING MERCHANTS
  // =========================================================
  @Get('admin/applications')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get pending merchant verifications',
  })
  getPendingMerchants() {
    return this.merchantProfileService.getPendingMerchants();
  }

  // =========================================================
  // ADMIN → APPROVE MERCHANT
  // =========================================================

  @Patch(':id/approve')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Approve merchant',
  })
  approveMerchant(@Param('id') id: string) {
    return this.merchantProfileService.approveMerchant(id);
  }

  // =========================================================
  // ADMIN → REJECT MERCHANT
  // =========================================================

  @Patch(':id/reject')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Reject merchant',
  })
  rejectMerchant(@Param('id') id: string, @Body() dto: RejectMerchantDto) {
    return this.merchantProfileService.rejectMerchant(id, dto);
  }

  // =========================================================
  // ADMIN → SUSPEND MERCHANT
  // =========================================================

  @Patch(':id/suspend')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Suspend merchant',
  })
  suspendMerchant(@Param('id') id: string, @Body() dto: SuspendMerchantDto) {
    return this.merchantProfileService.suspendMerchant(id, dto.reason);
  }

  // =========================================================
  // ADMIN → UNSUSPEND MERCHANT
  // =========================================================

  @Patch(':id/unsuspend')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Unsuspend merchant',
  })
  unsuspendMerchant(@Param('id') id: string) {
    return this.merchantProfileService.unsuspendMerchant(id);
  }

  // =========================================================
  // ADMIN → MERCHANT MANAGEMENT
  // =========================================================
  @Get('admin/merchant-management')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get merchant management list',
  })
  getMerchantManagementList(
    @Query('search') search?: string,

    @Query('status') status?: MerchantAccessStatusEnum,

    @Query('page') page = 1,

    @Query('limit') limit = 10,
  ) {
    return this.merchantProfileService.getMerchantManagementList(
      search,
      status,
      Number(page),
      Number(limit),
    );
  }

  // =========================================================
  // ADMIN → EXPORT MERCHANT MANAGEMENT EXCEL
  // =========================================================

  @Get('admin/merchant-management/export/excel')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export merchant management excel',
  })
  async exportMerchantManagementExcel(
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('status')
    status?: MerchantAccessStatusEnum,
  ) {
    const workbook =
      await this.merchantProfileService.exportMerchantManagementExcel(
        search,
        status,
      );

    const date = new Date().toISOString().split('T')[0];

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="merchant-management-${date}.xlsx"`,
    );

    await workbook.xlsx.write(res);

    res.end();
  }

  // =========================================================
  // ADMIN → EXPORT PDF MERCHANT MANAGEMENT (FULL)
  // =========================================================

  @Get('admin/merchant-management/export/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export merchant management PDF',
  })
  async exportMerchantManagementPdf(
    @Res() res: Response,
    @Query('search') search?: string,
    @Query('status') status?: MerchantAccessStatusEnum,
  ) {
    return this.merchantProfileService.exportMerchantManagementPdf(
      res,
      search,
      status,
    );
  }

  // =========================================================
  // ADMIN → EXPORT MERCHANT PDF PERSATUAN
  // =========================================================

  @Get('admin/merchant-management/:id/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export merchant detail PDF',
  })
  exportMerchantPdf(@Param('id') id: string, @Res() res: Response) {
    return this.merchantProfileService.exportMerchantPdf(id, res);
  }
}


