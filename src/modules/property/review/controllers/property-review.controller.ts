import {
  Controller,
  Post,
  Body,
  Param,
  Get,
  Delete,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyReviewService } from '../services/property-review.service';
import { CreatePropertyReviewDto } from '../dto/create-property-review.dto';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

@ApiTags('Property Review')
@Controller('property/reviews')
export class PropertyReviewController {
  constructor(private readonly service: PropertyReviewService) {}

  // ===== PUBLIC: create / update =====
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.PUBLIC)
  @ApiBearerAuth()
  @Post(':propertyId')
  @ApiOperation({ summary: 'Buat/ubah review property (PUBLIC)' })
  createOrUpdate(
    @Req() req: any,
    @Param('propertyId') propertyId: string,
    @Body() dto: CreatePropertyReviewDto,
  ) {
    return this.service.createOrUpdate(req.user, propertyId, dto);
  }

  // ===== PUBLIC: list review per property =====
  @Get('property/:propertyId')
  @ApiOperation({ summary: 'Daftar review property' })
  getByProperty(
    @Param('propertyId') propertyId: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findByProperty(
      propertyId,
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
    );
  }

  // ===== PUBLIC: aggregate =====
  @Get('property/:propertyId/aggregate')
  @ApiOperation({ summary: 'Rata-rata rating & total review' })
  getAggregate(@Param('propertyId') propertyId: string) {
    return this.service.getAggregate(propertyId);
  }

  // ===== PUBLIC: review saya =====
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.PUBLIC)
  @ApiBearerAuth()
  @Get('property/:propertyId/me')
  @ApiOperation({ summary: 'Review saya pada property (prefill edit)' })
  getMyReview(@Req() req: any, @Param('propertyId') propertyId: string) {
    return this.service.findMyReview(req.user, propertyId);
  }

  // ===== PUBLIC: hapus review sendiri =====
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.PUBLIC)
  @ApiBearerAuth()
  @Delete(':id/my')
  @ApiOperation({ summary: 'Hapus review sendiri (PUBLIC)' })
  deleteMyReview(@Req() req: any, @Param('id') id: string) {
    return this.service.deleteMyReview(req.user, id);
  }

  // ===== OWNER: lihat review property-nya (tanpa balas) =====
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
  @ApiBearerAuth()
  @Get('owner/property/:propertyId')
  @ApiOperation({ summary: 'Review property milik owner (lihat saja)' })
  getOwnerPropertyReviews(
    @Req() req: any,
    @Param('propertyId') propertyId: string,
  ) {
    return this.service.getOwnerPropertyReviews(req.user, propertyId);
  }

  // ===== ADMIN =====
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Get('admin')
  @ApiOperation({ summary: 'Semua review (ADMIN)' })
  findAll() {
    return this.service.findAll();
  }

  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard)
  @PropertyRoles(PropertyRoleEnum.ADMIN)
  @ApiBearerAuth()
  @Delete(':id')
  @ApiOperation({ summary: 'Hapus review (ADMIN)' })
  delete(@Param('id') id: string) {
    return this.service.delete(id);
  }
}
