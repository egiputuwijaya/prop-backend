import {
  Controller,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Req,
  Get,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { AdminPropertyUsersService } from '../services/admin-property-users.service';
import { BlockUserDto } from '../dto/block-user.dto';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

@ApiTags('Property Users Management (Admin)')
@ApiBearerAuth()
@Controller('property/admin/users')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
@PropertyRoles(PropertyRoleEnum.ADMIN)
export class AdminPropertyUsersController {
  constructor(private readonly service: AdminPropertyUsersService) {}

  // =========================
  // AMBIL SEMUA PENGGUNA
  // =========================
  @Get()
  @ApiOperation({ summary: 'List pengguna property' })
  getAllUsers(
    @Query('page') page: string,
    @Query('limit') limit: string,
    @Query('status') status: string,
    @Query('search') search: string,
  ) {
    return this.service.getAllUsers(
      Number(page) || 1,
      Number(limit) || 10,
      status,
      search,
    );
  }

  // =========================
  // RIWAYAT AKUN TERHAPUS
  // =========================
  @Get('deleted')
  @ApiOperation({ summary: 'List akun yang terhapus (soft delete)' })
  getDeletedUsers(@Query('page') page: string, @Query('limit') limit: string) {
    return this.service.getDeletedUsers(Number(page) || 1, Number(limit) || 10);
  }

  // =========================
  // EXPORT EXCEL — SELURUH PENGGUNA
  // =========================
  @Get('export/excel')
  @ApiOperation({ summary: 'Export Excel seluruh pengguna' })
  async exportExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const workbook = await this.service.exportUsersExcel(status, search);
    const date = new Date().toISOString().split('T')[0];
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="pengguna-${date}.xlsx"`,
    );
    await workbook.xlsx.write(res);
    res.end();
  }

  // =========================
  // EXPORT PDF — SELURUH PENGGUNA
  // =========================
  @Get('export/pdf')
  @ApiOperation({ summary: 'Export PDF seluruh pengguna' })
  async exportPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.service.exportUsersPdf(status, search);
    const date = new Date().toISOString().split('T')[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="pengguna-${date}.pdf"`,
    );
    res.end(buffer);
  }

  // =========================
  // EXPORT PDF — DETAIL SATU PENGGUNA
  // =========================
  @Get(':id/pdf')
  @ApiOperation({ summary: 'Export PDF detail satu pengguna' })
  exportUserPdf(@Param('id') id: string, @Res() res: Response) {
    return this.service.exportUserPdf(id, res);
  }

  // =========================
  // SUSPEND AKUN
  // =========================
  @Patch(':id/block')
  @ApiOperation({ summary: 'Suspend akun pengguna' })
  blockUser(@Param('id') id: string, @Body() dto: BlockUserDto, @Req() req) {
    return this.service.blockUser(id, dto, req.user.id);
  }

  // =========================
  // BUKA SUSPEND AKUN
  // =========================
  @Patch(':id/unblock')
  @ApiOperation({ summary: 'Buka suspend akun pengguna' })
  unblockUser(@Param('id') id: string, @Req() req) {
    return this.service.unblockUser(id, req.user.id);
  }

  // =========================
  // RESTORE AKUN (< 30 HARI)
  // =========================
  @Patch(':id/restore')
  @ApiOperation({ summary: 'Restore akun terhapus (< 30 hari)' })
  restoreUser(@Param('id') id: string, @Req() req) {
    return this.service.restoreUser(id, req.user.id);
  }

  // =========================
  // HAPUS AKUN (SOFT DELETE)
  // =========================
  @Delete(':id')
  @ApiOperation({ summary: 'Hapus akun pengguna (soft delete)' })
  deleteUser(
    @Param('id') id: string,
    @Query('reason') reason: string,
    @Req() req,
  ) {
    return this.service.deleteUser(id, { reason }, req.user.id);
  }
}
