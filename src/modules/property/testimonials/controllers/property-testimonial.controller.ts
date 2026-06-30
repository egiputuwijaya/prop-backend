import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

import { PropertyTestimonialService } from '../services/property-testimonial.service';

@ApiTags('Property Testimonial')
@Controller('property/testimonials')
export class PropertyTestimonialController {
  constructor(private readonly service: PropertyTestimonialService) {}

  // =========================================================
  // PUBLIC → LIST DIPUBLIKASIKAN  (deklarasi sebelum :id)
  // =========================================================
  @Get('published')
  @ApiOperation({ summary: 'List testimonial yang dipublikasikan (publik)' })
  published() {
    return this.service.findPublished();
  }

  // =========================================================
  // PUBLIC → SAJIKAN FOTO AVATAR
  // =========================================================
  @Get('avatar/:filename')
  @ApiOperation({ summary: 'Preview foto avatar testimonial' })
  avatar(@Param('filename') filename: string, @Res() res: Response) {
    if (filename.includes('..') || filename.includes('/')) {
      throw new BadRequestException('Nama file tidak valid');
    }
    const filePath = path.join(
      process.cwd(),
      'uploads_private',
      'testimonials',
      filename,
    );
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File tidak ditemukan');
    }
    return res.sendFile(filePath);
  }

  // =========================================================
  // ADMIN → LIST SEMUA
  // =========================================================
  @Get()
  @ApiBearerAuth()
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiOperation({ summary: 'List semua testimonial (admin)' })
  findAll() {
    return this.service.findAll();
  }

  // =========================================================
  // ADMIN → DETAIL
  // =========================================================
  @Get(':id')
  @ApiBearerAuth()
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Detail testimonial (admin)' })
  findOne(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  // =========================================================
  // ADMIN → CREATE (multipart: avatar)
  // =========================================================
  @Post()
  @ApiBearerAuth()
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiOperation({ summary: 'Buat testimonial (admin)' })
  create(@Body() body: any, @UploadedFile() file?: Express.Multer.File) {
    return this.service.create(body, file);
  }

  // =========================================================
  // ADMIN → UPDATE (multipart: avatar)
  // =========================================================
  @Patch(':id')
  @ApiBearerAuth()
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @UseInterceptors(FileInterceptor('avatar'))
  @ApiOperation({ summary: 'Update testimonial (admin)' })
  update(
    @Param('id') id: string,
    @Body() body: any,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.service.update(id, body, file);
  }

  // =========================================================
  // ADMIN → DELETE
  // =========================================================
  @Delete(':id')
  @ApiBearerAuth()
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiOperation({ summary: 'Hapus testimonial (admin)' })
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
