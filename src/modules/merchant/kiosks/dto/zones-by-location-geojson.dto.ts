import { ApiProperty } from '@nestjs/swagger';

class GeometryDto {
  @ApiProperty({ example: 'Polygon' })
  type!: string;

  @ApiProperty({
    description: 'Koordinat polygon zona',
    example: [
      [
        [101.4478, -0.5071],
        [101.448, -0.5072],
        [101.4482, -0.507],
        [101.4478, -0.5071],
      ],
    ],
    type: 'array',
  })
  coordinates!: number[][][];
}

class PropertiesDto {
  @ApiProperty({ example: 'uuid-zone-id' })
  id!: string;

  @ApiProperty({ example: 'Zona A' })
  name!: string;

  @ApiProperty({ example: 'Zona khusus makanan' })
  description!: string;

  @ApiProperty({
    example: 'Food & Beverage',
    description: 'Kategori zona (nullable)',
    nullable: true,
  })
  category!: string | null;
}

class FeatureDto {
  @ApiProperty({ example: 'Feature' })
  type!: string;

  @ApiProperty({ type: GeometryDto })
  geometry!: GeometryDto;

  @ApiProperty({ type: PropertiesDto })
  properties!: PropertiesDto;
}

export class ZonesByLocationGeoJSONDto {
  @ApiProperty({ example: 'FeatureCollection' })
  type!: string;

  @ApiProperty({
    type: [FeatureDto],
    description: 'Daftar zona dalam lokasi',
  })
  features!: FeatureDto[];
}
