import { ApiProperty } from '@nestjs/swagger';

export class CreateKioskResponseDto {
  @ApiProperty({ example: 'uuid-kiosk-id' })
  id!: string;

  @ApiProperty({ example: 'uuid-zone-id' })
  zoneId!: string;

  @ApiProperty({
    description: 'Geometry kios (format database / geo)',
    example: {},
  })
  geometry: any;
}
