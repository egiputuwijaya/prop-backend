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

import { PropertyJwtAuthGuard } from 'src/modules/property/auth/guards/property-jwt.guard';

import { PropertyRolesGuard } from 'src/modules/property/auth/guards/property-roles.guard';

import { PropertyRoles } from 'src/modules/property/auth/decorators/property-roles.decorator';

import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

import { PannellumService } from '../services/pannellum.service';

import { PannellumUploader } from '../entities/property-pannellum.entity';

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
@Controller('property')
export class PannellumController {
  constructor(private readonly service: PannellumService) {}

  // =========================================================
  // PUBLIC
  // =========================================================

  @Get('public/properties/:propertyId/pannellums')
  @ApiOperation({
    summary: 'List pannellum properti (public)',
  })
  listPublic(@Param('propertyId') propertyId: string) {
    return this.service.list(propertyId);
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

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @Get('admin/properties/:propertyId/pannellums')
  @ApiOperation({
    summary: 'List pannellum properti (admin)',
  })
  listAdmin(@Param('propertyId') propertyId: string) {
    return this.service.list(propertyId);
  }

  // =========================================================
  // ADMIN: UPLOAD
  // =========================================================

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @Post('admin/properties/:propertyId/pannellums')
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
    summary: 'Upload pannellum properti (admin)',
  })
  uploadAdmin(
    @Param('propertyId') propertyId: string,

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
      propertyId,
      file.filename,
      label,
      PannellumUploader.ADMIN,
      moilOptions,
    );
  }

  // =========================================================
  // ADMIN: UPDATE LABEL
  // =========================================================

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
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
