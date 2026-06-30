import {
  Controller,
  Post,
  Param,
  Body,
  Get,
  UseGuards,
  Req,
  Res,
  Query,
} from '@nestjs/common';

import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import type { Response } from 'express';

import { KioskDeletionService } from '../services/kiosk-deletion.service';
import { RequestDeleteDto } from '../dto/request-delete.dto';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';

@ApiTags('Kiosk Deletion')
@ApiBearerAuth()
@Controller('merchant/kiosks')
export class KioskDeletionController {
  constructor(private readonly deletionService: KioskDeletionService) {}

  // =========================================
  // MERCHANT - REQUEST DELETE
  // =========================================
  @UseGuards(MerchantJwtAuthGuard)
  @Post(':id/delete-request')
  @ApiOperation({ summary: 'Request kiosk deletion (merchant)' })
  requestDelete(
    @Param('id') id: string,
    @Body() dto: RequestDeleteDto,
    @Req() req: any,
  ) {
    return this.deletionService.requestDelete(id, req.user.id, dto);
  }

  // =========================================
  // ADMIN - LIST REQUEST
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('/admin/deletion-requests')
  @ApiOperation({ summary: 'Get all kiosk deletion requests (admin)' })
  getAllRequests() {
    return this.deletionService.getAllRequests();
  }

  // =========================================
  // ADMIN - APPROVE
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('/admin/deletion-requests/:id/approve')
  @ApiOperation({ summary: 'Approve deletion request (admin)' })
  approve(@Param('id') id: string) {
    return this.deletionService.approveRequest(id);
  }

  // =========================================
  // ADMIN - REJECT
  // =========================================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('/admin/deletion-requests/:id/reject')
  @ApiOperation({ summary: 'Reject deletion request (admin)' })
  reject(@Param('id') id: string, @Body('reason') reason: string) {
    return this.deletionService.rejectRequest(id, reason);
  }

  // =========================================
  // STATUS YANG DIKIRIM KE MERCHANT
  // =========================================
  @Get(':id/deletion-status')
  @UseGuards(MerchantJwtAuthGuard)
  @ApiOperation({ summary: 'Get deletion status (merchant)' })
  getDeletionStatus(@Param('id') id: string, @Req() req: any) {
    return this.deletionService.getDeletionStatus(id, req.user.id);
  }

  // =========================================
  // EXPORT RIWAYAT PENGAJUAN HAPUS KIOS EXCEL
  // =========================================
  @Get('/admin/deletion-requests/export/excel')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const workbook = await this.deletionService.exportExcel(status, search);

    const date = new Date().toISOString().split('T')[0];

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="kiosk-deletion-${date}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  // =========================================
  // EXPORT RIWAYAT PENGAJUAN HAPUS KIOS PDF SELURUH
  // =========================================
  @Get('/admin/deletion-requests/export/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.deletionService.exportPdf(status, search);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="kiosk-deletion.pdf"',
    );

    res.send(buffer);
  }

  // =========================================
  // EXPORT PDF DETAIL RIWAYAT PENGHAPUSAN SATUAN
  // =========================================

  @Get('/admin/deletion-requests/:id/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportDeletionPdf(@Param('id') id: string, @Res() res: Response) {
    return this.deletionService.exportDeletionPdf(id, res);
  }
}


