import { ApiProperty } from '@nestjs/swagger';

export class KioskByZoneResponseDto {
  @ApiProperty({
    example: 'uuid-kiosk-id',
    description: 'ID unik kios',
  })
  id!: string;

  @ApiProperty({
    example: 'A1',
    description: 'Kode kios',
  })
  code!: string;

  @ApiProperty({
    example: 'available',
    enum: ['available', 'occupied'],
    description: 'Status kios',
  })
  status!: 'available' | 'occupied';

  @ApiProperty({
    example: {
      type: 'Polygon',
      coordinates: [],
    },
    description: 'Geometry kios dalam format GeoJSON',
  })
  geometry: any;
}
