import { ApiProperty } from '@nestjs/swagger';

export class CreateManyKioskResponseDto {
  @ApiProperty({ example: 'uuid-kiosk-id' })
  id!: string;

  @ApiProperty({ example: 'Kios Kopi A' })
  name!: string;

  @ApiProperty({ example: 'uuid-zone-id' })
  zoneId!: string;

  @ApiProperty({
    description: 'Geometry kios',
    example: {},
  })
  geometry: any;
}
