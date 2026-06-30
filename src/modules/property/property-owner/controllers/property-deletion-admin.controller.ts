import {
  Body,
  Controller,
  Get,
  Param,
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

import { PropertyDeletionService } from '../services/property-deletion.service';

@ApiTags('Property Deletion (Admin)')
@ApiBearerAuth()
@Controller('property/admin/property-deletions')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
@PropertyRoles(PropertyRoleEnum.ADMIN)
export class PropertyDeletionAdminController {
  constructor(private readonly service: PropertyDeletionService) {}

  @Get()
  @ApiOperation({ summary: 'List pengajuan penghapusan property' })
  list(@Query('status') status?: string, @Query('search') search?: string) {
    return this.service.listRequests(status, search);
  }

  // ----- RIWAYAT (disetujui + ditolak) -----
  @Get('history')
  @ApiOperation({ summary: 'Riwayat pengajuan hapus property' })
  history(
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.service.getHistory(status, search, startDate, endDate);
  }

  @Get('history/export/excel')
  @ApiOperation({ summary: 'Export Excel riwayat hapus property' })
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
      `attachment; filename="riwayat-hapus-property-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  @Get('history/export/pdf')
  @ApiOperation({ summary: 'Export PDF riwayat hapus property' })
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

  @Get(':id/pdf')
  @ApiOperation({ summary: 'Export PDF detail satu pengajuan hapus property' })
  exportDeletionPdf(@Param('id') id: string, @Res() res: Response) {
    return this.service.exportDeletionPdf(id, res);
  }

  @Post(':id/approve')
  @ApiOperation({
    summary: 'Setujui penghapusan (property dihapus permanen + email)',
  })
  approve(@Param('id') id: string) {
    return this.service.approveRequest(id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Tolak penghapusan (email + alasan)' })
  reject(@Param('id') id: string, @Body('reason') reason: string) {
    return this.service.rejectRequest(id, reason);
  }
}
