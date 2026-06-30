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
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyOwnerActiveGuard } from '../../auth/guards/property-owner-active.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

import { OwnerPropertyService } from '../services/owner-property.service';
import { PropertyDeletionService } from '../services/property-deletion.service';
import { UpdateOwnerPropertyDto } from '../dto/owner/update-owner-property.dto';
import {
  CreatePropertyPaymentDto,
  UpdatePropertyPaymentDto,
} from '../dto/owner/create-property-payment.dto';
import { RequestPropertyDeletionDto } from '../dto/owner/request-property-deletion.dto';

@ApiTags('Owner Property')
@ApiBearerAuth()
@Controller('property/owner/properties')
@UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
@PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
export class OwnerPropertyController {
  constructor(
    private readonly service: OwnerPropertyService,
    private readonly deletionService: PropertyDeletionService,
  ) {}

  // ============ PENGAJUAN PENGHAPUSAN ============
  @Post(':id/delete-request')
  @ApiOperation({ summary: 'Ajukan penghapusan property (owner)' })
  requestDelete(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: RequestPropertyDeletionDto,
  ) {
    return this.deletionService.requestDelete(req.user.id, id, dto);
  }

  @Get(':id/deletion-status')
  @ApiOperation({ summary: 'Status pengajuan penghapusan property (owner)' })
  deletionStatus(@Req() req, @Param('id') id: string) {
    return this.deletionService.getDeletionStatus(id, req.user.id);
  }

  @Get()
  @ApiOperation({ summary: 'List property terverifikasi milik owner' })
  list(@Req() req) {
    return this.service.listMine(req.user.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detail property milik owner' })
  detail(@Req() req, @Param('id') id: string) {
    return this.service.getMine(req.user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update harga per kategori sewa' })
  update(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: UpdateOwnerPropertyDto,
  ) {
    return this.service.updatePrices(req.user.id, id, dto);
  }

  // ============ FOTO ============
  @Post(':id/photos')
  @UseInterceptors(FileInterceptor('photo'))
  @ApiOperation({ summary: 'Tambah foto galeri (multipart: photo + caption)' })
  addPhoto(
    @Req() req,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('caption') caption?: string,
  ) {
    return this.service.addPhoto(req.user.id, id, file, caption);
  }

  @Patch(':id/photos/:photoId')
  @ApiOperation({ summary: 'Update caption foto' })
  updatePhoto(
    @Req() req,
    @Param('id') id: string,
    @Param('photoId') photoId: string,
    @Body('caption') caption: string,
  ) {
    return this.service.updatePhotoCaption(req.user.id, id, photoId, caption);
  }

  @Delete(':id/photos/:photoId')
  @ApiOperation({ summary: 'Hapus foto galeri' })
  deletePhoto(
    @Req() req,
    @Param('id') id: string,
    @Param('photoId') photoId: string,
  ) {
    return this.service.deletePhoto(req.user.id, id, photoId);
  }

  // ============ PEMBAYARAN ============
  @Post(':id/payments')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Tambah opsi pembayaran (QRIS: file+caption / REKENING: no+bank)',
  })
  addPayment(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: CreatePropertyPaymentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.service.addPayment(req.user.id, id, dto, file);
  }

  @Patch(':id/payments/:paymentId')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Update opsi pembayaran' })
  updatePayment(
    @Req() req,
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Body() dto: UpdatePropertyPaymentDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.service.updatePayment(req.user.id, id, paymentId, dto, file);
  }

  @Delete(':id/payments/:paymentId')
  @ApiOperation({ summary: 'Hapus opsi pembayaran' })
  deletePayment(
    @Req() req,
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
  ) {
    return this.service.deletePayment(req.user.id, id, paymentId);
  }
}
