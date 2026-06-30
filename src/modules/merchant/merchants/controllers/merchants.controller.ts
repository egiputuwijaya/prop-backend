import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
  NotFoundException,
  Res,
  Query,
} from '@nestjs/common';

import * as path from 'path';
import * as fs from 'fs';
import type { Response } from 'express';
import { MerchantService } from '../services/merchant.service';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';

import { RoleEnum } from 'src/common/enums/merchant/role.enum';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('Merchant')
@Controller('merchant')
export class MerchantController {
  constructor(private readonly merchantService: MerchantService) {}
  // =========================
  // ACCESS FILE (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('files/:folder/:filename')
  getFile(
    @Param('folder') folder: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const basePath = path.join(process.cwd(), 'uploads_private');
    const filePath = path.join(basePath, folder, filename);

    // 🔥 PATH TRAVERSAL DEFENSE
    if (!filePath.startsWith(basePath)) {
      throw new BadRequestException('Invalid path');
    }

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }

    return res.sendFile(filePath);
  }
}


