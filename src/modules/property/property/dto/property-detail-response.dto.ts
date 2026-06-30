import { ApiProperty } from '@nestjs/swagger';

class GeometryDto {
  @ApiProperty({ example: 'Polygon' })
  type!: string;

  @ApiProperty({
    example: [
      [
        [101.4478, -0.5071],
        [101.4479, -0.5072],
        [101.448, -0.5071],
        [101.4478, -0.5071],
      ],
    ],
    description: 'Koordinat polygon properti',
    type: 'array',
  })
  coordinates!: number[][][];
}

class ZoneDto {
  @ApiProperty({ example: 'uuid-zone-id' })
  id!: string;
}

export class PropertyDetailResponseDto {
  @ApiProperty({ example: 'uuid-property-id' })
  id!: string;

  @ApiProperty({ example: 'Properti Kopi Mantap' })
  name!: string;

  @ApiProperty({
    example: 'AVAILABLE',
    description: 'Status properti (AVAILABLE / OCCUPIED / dll)',
  })
  status!: string;

  @ApiProperty({ type: GeometryDto })
  geometry!: GeometryDto;

  @ApiProperty({ type: ZoneDto })
  zone!: ZoneDto;
}
