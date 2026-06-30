import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';

import { diskStorage } from 'multer';

import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';

import { RolesGuard } from 'src/common/guards/roles.guard';

import { Roles } from 'src/common/decorators/roles.decorator';

import { RoleEnum } from 'src/common/enums/merchant/role.enum';

import { PannellumService } from '../services/pannellum.service';

import { PannellumUploader } from '../entities/kiosk-pannellum.entity';

import { listCameraOptions } from '../moilcv/camera-configs';

// =========================================================
// HELPERS
// =========================================================

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') {
    return fallback;
  }

  return value === 'true' || value === '1';
}

// =========================================================
// STORAGE
// =========================================================

const pannellumStorage = diskStorage({
  destination: './uploads/pannellums',

  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname.replace(/\s/g, '-');

    cb(null, uniqueName);
  },
});

// =========================================================
// FILE FILTER
// =========================================================

const pannellumFileFilter = (req: any, file: Express.Multer.File, cb: any) => {
  if (!file.mimetype.startsWith('image/')) {
    return cb(
      new BadRequestException('File pannellum harus berupa gambar (JPG/PNG)'),
      false,
    );
  }

  cb(null, true);
};

@ApiTags('Pannellums')
@ApiBearerAuth()
@Controller()
export class PannellumController {
  constructor(private readonly service: PannellumService) {}

  // =========================================================
  // PUBLIC
  // =========================================================

  @Get('public/kiosks/:kioskId/pannellums')
  @ApiOperation({
    summary: 'List pannellum kios (public)',
  })
  listPublic(@Param('kioskId') kioskId: string) {
    return this.service.list(kioskId);
  }

  // =========================================================
  // PUBLIC: MOIL CAMERA PRESETS
  // =========================================================

  @Get('public/moil-cameras')
  @ApiOperation({
    summary: 'List preset kamera MoilCV',
  })
  listMoilCameras() {
    return listCameraOptions();
  }

  // =========================================================
  // ADMIN: LIST
  // =========================================================

  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('admin/kiosks/:kioskId/pannellums')
  @ApiOperation({
    summary: 'List pannellum kios (admin)',
  })
  listAdmin(@Param('kioskId') kioskId: string) {
    return this.service.list(kioskId);
  }

  // =========================================================
  // ADMIN: UPLOAD
  // =========================================================

  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Post('admin/kiosks/:kioskId/pannellums')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: pannellumStorage,

      fileFilter: pannellumFileFilter,

      limits: {
        fileSize: 20 * 1024 * 1024,
      },
    }),
  )
  @ApiOperation({
    summary: 'Upload pannellum kios (admin)',
  })
  uploadAdmin(
    @Param('kioskId') kioskId: string,

    @UploadedFile()
    file: Express.Multer.File,

    @Body('label')
    label: string,

    @Body('cameraConfig')
    cameraConfig: string,

    @Body('flipH')
    flipH: string,

    @Body('flipV')
    flipV: string,
  ) {
    if (!file) {
      throw new BadRequestException('File pannellum tidak ditemukan');
    }

    const moilOptions = cameraConfig
      ? {
          cameraConfig,

          flipH: parseBool(flipH, false),

          flipV: parseBool(flipV, false),
        }
      : undefined;

    return this.service.create(
      kioskId,
      file.filename,
      label,
      PannellumUploader.ADMIN,
      moilOptions,
    );
  }

  // =========================================================
  // ADMIN: UPDATE LABEL
  // =========================================================

  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Patch('admin/pannellums/:pannellumId')
  @ApiOperation({
    summary: 'Update label pannellum',
  })
  updateAdmin(
    @Param('pannellumId')
    pannellumId: string,

    @Body('label')
    label: string,
  ) {
    return this.service.updateLabel(pannellumId, label);
  }

  // =========================================================
  // ADMIN: DELETE
  // =========================================================

  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Delete('admin/pannellums/:pannellumId')
  @ApiOperation({
    summary: 'Hapus pannellum',
  })
  removeAdmin(
    @Param('pannellumId')
    pannellumId: string,
  ) {
    return this.service.remove(pannellumId);
  }
}


