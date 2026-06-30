import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyOwnerActiveGuard } from '../../auth/guards/property-owner-active.guard';

import { PropertyApplicationService } from '../services/property-application.service';
import { UpdatePropertyApplicationDto } from '../dto/application/update-property-application.dto';

@ApiTags('Property Application (Owner)')
@ApiBearerAuth()
@Controller('property/property-applications')
@UseGuards(PropertyJwtAuthGuard, PropertyOwnerActiveGuard)
export class PropertyApplicationController {
  constructor(private readonly service: PropertyApplicationService) {}

  // ============ DRAFT ============
  @Get('draft')
  @ApiOperation({ summary: 'Ambil/buat draft pengajuan property' })
  getDraft(@Req() req) {
    return this.service.getOrCreateDraft(req.user.id);
  }

  // ============ RIWAYAT & PROPERTY SAYA ============
  @Get('history')
  @ApiOperation({ summary: 'Riwayat pengajuan saya' })
  history(@Req() req) {
    return this.service.getHistory(req.user.id);
  }

  @Get('my')
  @ApiOperation({ summary: 'Property saya (pengajuan disetujui)' })
  my(@Req() req) {
    return this.service.getMy(req.user.id);
  }

  @Get('my/:id')
  @ApiOperation({ summary: 'Detail property/pengajuan saya' })
  myDetail(@Req() req, @Param('id') id: string) {
    return this.service.getMyDetail(req.user.id, id);
  }

  // ============ UPDATE DRAFT ============
  @Patch(':id')
  @ApiOperation({ summary: 'Update field draft pengajuan' })
  update(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: UpdatePropertyApplicationDto,
  ) {
    return this.service.updateDraft(req.user.id, id, dto);
  }

  // ============ FOTO ============
  @Post(':id/photos')
  @UseInterceptors(FileInterceptor('photo'))
  @ApiOperation({ summary: 'Upload foto pengajuan (multipart: photo)' })
  uploadPhoto(
    @Req() req,
    @Param('id') id: string,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.service.uploadPhoto(req.user.id, id, file);
  }

  @Delete(':id/photos/:filename')
  @ApiOperation({ summary: 'Hapus foto pengajuan' })
  removePhoto(
    @Req() req,
    @Param('id') id: string,
    @Param('filename') filename: string,
  ) {
    return this.service.removePhoto(req.user.id, id, filename);
  }

  // ============ SUBMIT ============
  @Post(':id/apply')
  @ApiOperation({ summary: 'Kirim pengajuan property' })
  apply(@Req() req, @Param('id') id: string) {
    return this.service.apply(req.user.id, id);
  }
}
