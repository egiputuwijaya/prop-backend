import {
  Controller,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  Request,
  Get,
  Query,
  Res,
  Req,
} from '@nestjs/common';

import { AdminUsersService } from '../services/admin.users.service';
import { BlockUserDto } from '../dto/block-user.dto';
import { DeleteUserDto } from '../dto/delete-user.dto';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import type { Response } from 'express';
import { ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@Controller('admin/users')
@UseGuards(MerchantJwtAuthGuard, RolesGuard)
@Roles(RoleEnum.ADMIN)
export class AdminUsersController {
  constructor(private readonly service: AdminUsersService) {}

  // =========================
  // AMBIL SEMUA PENGGUNA
  // =========================
  @Get()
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
  // BLOKIR USER
  // =========================
  @Patch(':id/block')
  blockUser(
    @Param('id') id: string,
    @Body() dto: BlockUserDto,
    @Request() req,
  ) {
    return this.service.blockUser(id, dto, req.user.id);
  }

  // =========================
  // BUKA BLOKIR USER
  // =========================
  @Patch(':id/unblock')
  unblockUser(@Param('id') id: string, @Request() req) {
    return this.service.unblockUser(id, req.user.id);
  }

  // =========================
  // HAPUS PERMANEN USER
  // =========================
  @Delete(':id')
  deleteUser(
    @Param('id') id: string,
    @Query('reason') reason: string,
    @Request() req,
  ) {
    return this.service.deleteUser(id, { reason }, req.user.id);
  }

  // =========================
  // RESTORE USER YANG SUDAH DIHAPUS KURANG DARI 30 HARI
  // =========================
  @Patch(':id/restore')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  restoreUser(@Param('id') id: string, @Req() req: any) {
    return this.service.restoreUser(id, req.user.id);
  }

  // =========================
  // MENAMPILKAN RIWAYAT DELETE
  // =========================
  @Get('deleted')
  getDeletedUsers(@Query('page') page: number, @Query('limit') limit: number) {
    return this.service.getDeletedUsers(page, limit);
  }

  // =========================
  // EXPORT EXCEL KELOLA PENGGUNA
  // =========================
  @Get('export/excel')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportUsersExcel(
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
      `attachment; filename="users-${date}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  // =========================
  // EXPORT PDF KELOLA PENGGUNA
  // =========================
  @Get('export/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.service.exportUsersPdf(status, search);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="users-report.pdf"`,
    );

    res.end(buffer);
  }

  // =========================
  // EXPORT PDF DETAIL USER
  // =========================
  @Get(':id/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export PDF detail user',
  })
  exportUserPdf(@Param('id') id: string, @Res() res: Response) {
    return this.service.exportUserPdf(id, res);
  }

  // =========================
  // EXPORT EXCEL RIWAYAT DELETE
  // =========================

  @Get('deleted/export/excel')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportDeletedUsersExcel(
    @Res() res: Response,
    @Query('search') search?: string,
  ) {
    const workbook = await this.service.exportDeletedUsersExcel(search);

    const date = new Date().toISOString().split('T')[0];

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="deleted-users-${date}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }

  // =========================
  // EXPORT PDF RIWAYAT DELETE
  // =========================

  @Get('deleted/export/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportDeletedUsersPdf(
    @Res() res: Response,
    @Query('search') search?: string,
  ) {
    const buffer = await this.service.exportDeletedUsersPdf(search);

    const date = new Date().toISOString().split('T')[0];

    res.setHeader('Content-Type', 'application/pdf');

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="deleted-users-${date}.pdf"`,
    );

    res.end(buffer);
  }
}


