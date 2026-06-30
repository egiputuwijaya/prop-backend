import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PropertyAvailabilityEnum } from 'src/common/enums/property/property-availability.enum';

export class UpdatePropertyAvailabilityEnumDto {
  @ApiProperty({ enum: PropertyAvailabilityEnum })
  @IsEnum(PropertyAvailabilityEnum)
  status!: PropertyAvailabilityEnum;
}
