import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { MerchantKioskService } from '../services/merchant-kiosk.service';
import { UpdateMyKioskDto } from '../dto/update-kiosk.dto';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';

@ApiTags('Merchant - Kiosks')
@UseGuards(MerchantJwtAuthGuard)
@ApiBearerAuth()
@Controller('merchant/kiosks')
export class MerchantKioskController {
  constructor(private readonly merchantKioskService: MerchantKioskService) {}

  //  1. LIST (dari kiosk_application)
  @Get()
  @ApiOperation({ summary: 'Get all approved kiosks of merchant' })
  findMyKiosks(@Req() req: any) {
    return this.merchantKioskService.findMyKiosks(req.user.id);
  }

  //  2. DETAIL (application)
  @Get(':id')
  @ApiOperation({ summary: 'Get detail of merchant kiosk (application)' })
  findOneMyKiosk(@Param('id') id: string, @Req() req: any) {
    return this.merchantKioskService.findOneMyKiosk(id, req.user.id);
  }

  //  3. UPDATE (edit business data)
  @Patch(':id')
  @ApiOperation({ summary: 'Update merchant kiosk data' })
  updateMyKiosk(
    @Param('id') id: string,
    @Body() dto: UpdateMyKioskDto,
    @Req() req: any,
  ) {
    return this.merchantKioskService.updateMyKiosk(id, req.user.id, dto);
  }
}


