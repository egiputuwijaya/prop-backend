import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { KioskStatus } from 'src/common/enums/merchant/kiosk-status.enum';

export class UpdateKioskStatusDto {
  @ApiProperty({ enum: KioskStatus })
  @IsEnum(KioskStatus)
  status!: KioskStatus;
}
