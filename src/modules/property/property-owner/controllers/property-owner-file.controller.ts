import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Res,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import * as path from 'path';
import * as fs from 'fs';

@ApiTags('Property Owner File')
@Controller('property/property-owner/file')
export class PropertyOwnerFileController {
  // =========================================================
  // PREVIEW FOTO KTP (private storage)
  // Nama file berupa UUID acak; disajikan tanpa guard agar
  // dapat dimuat langsung lewat <img src> seperti merchant hub.
  // =========================================================
  @Get('ktp/:filename')
  @ApiOperation({ summary: 'Preview foto KTP pengajuan property owner' })
  getKtp(@Param('filename') filename: string, @Res() res: Response) {
    if (filename.includes('..') || filename.includes('/')) {
      throw new BadRequestException('Nama file tidak valid');
    }

    const filePath = path.join(
      process.cwd(),
      'uploads_private',
      'property-owner',
      'ktp',
      filename,
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File tidak ditemukan');
    }

    return res.sendFile(filePath);
  }

  // =========================================================
  // PREVIEW FOTO PENGAJUAN PROPERTY
  // =========================================================
  @Get('application/:filename')
  @ApiOperation({ summary: 'Preview foto pengajuan property' })
  getApplicationPhoto(
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    if (filename.includes('..') || filename.includes('/')) {
      throw new BadRequestException('Nama file tidak valid');
    }

    const filePath = path.join(
      process.cwd(),
      'uploads_private',
      'property-application',
      'photos',
      filename,
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File tidak ditemukan');
    }

    return res.sendFile(filePath);
  }
}
