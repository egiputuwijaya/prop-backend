import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  UseGuards,
  Res,
  Query,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Delete,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import * as path from 'path';
import type { Response } from 'express';

import { MerchantKioskApplicationsService } from '../services/merchant-kiosk-applications.service';
import { UpdateKioskApplicationDto } from '../dto/update-kiosk-application.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { MerchantOnly } from 'src/common/decorators/merchant-only.decorator';

@ApiTags('Merchant Kiosk Applications')
@ApiBearerAuth()
@UseGuards(MerchantJwtAuthGuard)
@Controller('merchant/kiosk-applications')
export class MerchantKioskApplicationsController {
  constructor(private readonly service: MerchantKioskApplicationsService) {}

  // =========================
  // GET DRAFT
  // =========================
  @MerchantOnly()
  @Get('draft')
  @ApiOperation({ summary: 'Ambil draft pengajuan kios milik user' })
  getDraft(@Req() req: any) {
    return this.service.getDraft(req.user.id);
  }

  // =========================
  // CREATE DRAFT
  // =========================
  @MerchantOnly()
  @Post('draft')
  @ApiOperation({ summary: 'Buat draft baru pengajuan kios' })
  createDraft(@Req() req: any) {
    return this.service.createDraft(req.user.id);
  }

  // =========================
  // GET HISTORY (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('history')
  @ApiOperation({ summary: 'Ambil history pengajuan (approved & rejected)' })
  getHistory() {
    return this.service.getHistory();
  }

  // =========================
  // GET HISTORY (MERCHANT)
  // =========================
  @MerchantOnly()
  @Get('my')
  @ApiOperation({ summary: 'Ambil semua pengajuan milik merchant' })
  getMyApplications(@Req() req: any) {
    return this.service.getByUser(req.user.id);
  }

  // =========================
  // GET MY DETAIL PENGAJUAN (MERCHANT)
  // =========================
  @MerchantOnly()
  @Get('my/:id')
  @ApiOperation({ summary: 'Detail pengajuan kios milik merchant' })
  getMyDetail(@Param('id') id: string, @Req() req: any) {
    return this.service.getDetailByUser(id, req.user.id);
  }

  // =========================
  // UPDATE DRAFT
  // =========================
  @MerchantOnly()
  @Patch(':id')
  @ApiOperation({ summary: 'Update draft pengajuan kios (multi-step)' })
  @ApiParam({
    name: 'id',
    example: 'uuid-draft-id',
    description: 'ID draft kiosk application',
  })
  updateDraft(
    @Param('id') id: string,
    @Req() req: any,
    @Body() dto: UpdateKioskApplicationDto,
  ) {
    return this.service.updateDraft(id, req.user.id, dto);
  }

  // =========================
  // APPLY (FINAL SUBMIT)
  // =========================
  @MerchantOnly()
  @Post(':id/apply')
  @ApiOperation({ summary: 'Submit pengajuan kios (final)' })
  @ApiParam({
    name: 'id',
    example: 'uuid-draft-id',
    description: 'ID draft kiosk application',
  })
  apply(@Param('id') id: string, @Req() req: any) {
    return this.service.apply(id, req.user.id);
  }

  // =========================
  // VALIDASI KIOS
  // =========================
  @MerchantOnly()
  @Get('/kiosk/:kioskId/can-apply')
  @ApiOperation({ summary: 'Cek apakah user bisa apply ke kios tertentu' })
  @ApiParam({
    name: 'kioskId',
    example: 'uuid-kiosk-id',
    description: 'ID kios yang ingin diajukan',
  })
  canApply(@Param('kioskId') kioskId: string, @Req() req: any) {
    return this.service.canApplyKiosk(req.user.id, kioskId);
  }

  // =========================
  // UPLOAD FOTO PRODUK
  // =========================
  @MerchantOnly()
  @Post('product-photos')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/product-photos', // folder bebas
        filename: (req, file, cb) => {
          const uniqueName = Date.now() + '-' + file.originalname;
          cb(null, uniqueName);
        },
      }),
    }),
  )
  uploadProductPhoto(
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { kioskApplicationId: string; caption: string },
  ) {
    if (!file) {
      throw new BadRequestException('File tidak ditemukan');
    }

    return this.service.uploadProductPhoto(
      body.kioskApplicationId,
      file.filename,
      body.caption,
    );
  }

  // =========================
  // HAPUS FOTO PRODUK
  // =========================
  @MerchantOnly()
  @Delete('product-photos/:id')
  removeProductPhoto(@Param('id') id: string) {
    return this.service.removeProductPhoto(id);
  }
  // =========================
  // MENGAMBIL PREVIEW FOTO
  // =========================
  @Get('private/:filename')
  getPrivateFile(@Param('filename') filename: string, @Res() res: Response) {
    const root = path.join(process.cwd(), 'documents_private');

    console.log('ROOT:', root);
    console.log('FILE:', filename);

    return res.sendFile(filename, { root });
  }

  // =========================
  // MENGAMBIL SELURUH PENGAJUAN (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get()
  getAll(@Query('status') status?: string) {
    console.log('MASUK GET ALL:', status);
    return this.service.getAll(status);
  }

  // =========================
  // MENGAMBIL DETAIL PENGAJUAN BERDASARKAN ID (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get(':id')
  getById(@Param('id') id: string) {
    return this.service.getById(id);
  }

  // =========================
  // APPROVED PENGAJUAN (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post(':id/approve')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  approve(@Param('id') id: string, @Req() req: any) {
    return this.service.approve(id, req.user.id);
  }

  // =========================
  // REJECTED PENGAJUAN (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post(':id/reject')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  reject(
    @Param('id') id: string,
    @Body('reason') reason: string,
    @Req() req: any,
  ) {
    return this.service.reject(id, reason, req.user.id);
  }

  // =========================
  // EXPORT HISTORI KE PDF SELURUH (ADMIN)
  // =========================

  @Get('export/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportPdf(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const buffer = await this.service.exportKioskApplicationsPdf(
      status,
      search,
    );

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="kiosk-applications-report.pdf"`,
    );

    res.end(buffer);
  }

  // =========================
  // EXPORT PDF DETAIL PENGAJUAN SATUAN KIOS
  // =========================

  @Get(':id/pdf')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Export PDF detail pengajuan kios',
  })
  exportApplicationPdf(@Param('id') id: string, @Res() res: Response) {
    return this.service.exportApplicationPdf(id, res);
  }

  // =========================
  // EXPORT HISTORI KE EXCEL (ADMIN)
  // =========================
  @Get('export/excel')
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  async exportExcel(
    @Res() res: Response,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    const workbook = await this.service.exportExcel(status, search);

    const date = new Date().toISOString().split('T')[0];

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );

    res.setHeader(
      'Content-Disposition',
      `attachment; filename="kiosk-applications-${date}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  }
}


