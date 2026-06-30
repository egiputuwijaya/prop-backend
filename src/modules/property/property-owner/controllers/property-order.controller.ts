import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';
import { PropertyRolesGuard } from '../../auth/guards/property-roles.guard';
import { PropertyOwnerActiveGuard } from '../../auth/guards/property-owner-active.guard';
import { PropertyRoles } from '../../auth/decorators/property-roles.decorator';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';
import { PropertyOrderStatus } from 'src/common/enums/property/property-order-status.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';

import { PropertyOrderService } from '../services/property-order.service';
import {
  CreatePropertyOrderDto,
  ProcessPropertyOrderDto,
} from '../dto/owner/create-property-order.dto';

@ApiTags('Property Order')
@ApiBearerAuth()
@Controller('property')
export class PropertyOrderController {
  constructor(private readonly service: PropertyOrderService) {}

  // ===== CUSTOMER (semua user login) =====
  @Post('orders/:propertyId')
  @UseGuards(PropertyJwtAuthGuard)
  @ApiOperation({ summary: 'Buat pesanan penyewaan property (customer)' })
  create(
    @Req() req,
    @Param('propertyId') propertyId: string,
    @Body() dto: CreatePropertyOrderDto,
  ) {
    return this.service.createOrder(req.user.id, propertyId, dto);
  }

  @Get('orders')
  @UseGuards(PropertyJwtAuthGuard)
  @ApiOperation({ summary: 'Daftar pesanan saya (customer)' })
  myOrders(@Req() req, @Query('status') status?: PropertyOrderStatus) {
    return this.service.listMyOrders(req.user.id, status);
  }

  @Get('orders/:propertyId/availability')
  @ApiOperation({
    summary: 'Cek ketersediaan unit untuk slot tanggal/jam tertentu',
  })
  checkAvailability(
    @Param('propertyId') propertyId: string,
    @Query('rentalCategory') rentalCategory: RentalCategoryEnum,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('startTime') startTime?: string,
    @Query('endTime') endTime?: string,
  ) {
    return this.service.checkSlotAvailability(propertyId, {
      rentalCategory,
      startDate,
      endDate,
      startTime,
      endTime,
    });
  }

  // ===== OWNER =====
  @Get('owner/orders')
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
  @PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
  @ApiOperation({ summary: 'Daftar pesanan masuk (owner)' })
  ownerList(@Req() req, @Query('status') status?: PropertyOrderStatus) {
    return this.service.listOwnerOrders(req.user.id, status);
  }

  @Get('owner/orders/:id')
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
  @PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
  @ApiOperation({ summary: 'Detail pesanan (owner) + opsi pembayaran' })
  ownerDetail(@Req() req, @Param('id') id: string) {
    return this.service.getOwnerOrderDetail(req.user.id, id);
  }

  @Patch('owner/orders/:id/approve')
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
  @PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
  @ApiOperation({ summary: 'Setujui pesanan (owner) + email ke pemesan' })
  approve(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: ProcessPropertyOrderDto,
  ) {
    return this.service.approveOrder(req.user.id, id, dto);
  }

  @Patch('owner/orders/:id/reject')
  @UseGuards(PropertyJwtAuthGuard, PropertyRolesGuard, PropertyOwnerActiveGuard)
  @PropertyRoles(PropertyRoleEnum.PROPERTY_OWNER)
  @ApiOperation({ summary: 'Tolak pesanan (owner) + email ke pemesan' })
  reject(
    @Req() req,
    @Param('id') id: string,
    @Body() dto: ProcessPropertyOrderDto,
  ) {
    return this.service.rejectOrder(req.user.id, id, dto);
  }
}
