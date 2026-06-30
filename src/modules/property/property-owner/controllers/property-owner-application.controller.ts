import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { PropertyJwtAuthGuard } from '../../auth/guards/property-jwt.guard';

import { PropertyOwnerApplicationService } from '../services/property-owner-application.service';
import { ApplyPropertyOwnerDto } from '../dto/application/apply-property-owner.dto';

@ApiTags('Property Owner Application')
@Controller('property/property-owner')
export class PropertyOwnerApplicationController {
  constructor(
    private readonly applicationService: PropertyOwnerApplicationService,
  ) {}

  // =========================================================
  // PUBLIC → APPLY MENJADI PROPERTY OWNER
  // =========================================================
  @Post('apply')
  @UseGuards(PropertyJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Apply menjadi property owner (form + foto KTP)' })
  @UseInterceptors(FileInterceptor('identityPhoto'))
  apply(
    @Req() req,
    @Body() dto: ApplyPropertyOwnerDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.applicationService.apply(req.user.id, dto, file);
  }

  // =========================================================
  // PUBLIC → GET PENGAJUAN SAYA
  // =========================================================
  @Get('me')
  @UseGuards(PropertyJwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get pengajuan property owner saya' })
  getMyApplication(@Req() req) {
    return this.applicationService.getMyApplication(req.user.id);
  }
}
