import { ApiProperty } from '@nestjs/swagger';

export class PropertyByZoneResponseDto {
  @ApiProperty({
    example: 'uuid-property-id',
    description: 'ID unik properti',
  })
  id!: string;

  @ApiProperty({
    example: 'A1',
    description: 'Kode properti',
  })
  code!: string;

  @ApiProperty({
    example: 'available',
    enum: ['available', 'occupied'],
    description: 'Status properti',
  })
  status!: 'available' | 'occupied';

  @ApiProperty({
    example: {
      type: 'Polygon',
      coordinates: [],
    },
    description: 'Geometry properti dalam format GeoJSON',
  })
  geometry: any;
}
