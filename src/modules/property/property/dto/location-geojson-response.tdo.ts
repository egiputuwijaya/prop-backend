import { ApiProperty } from '@nestjs/swagger';

class GeometryDto {
  @ApiProperty({
    example: 'Polygon',
  })
  type!: string;

  @ApiProperty({
    example: [
      [
        [101.4478, -0.5071],
        [101.448, -0.5072],
        [101.4482, -0.507],
        [101.4478, -0.5071],
      ],
    ],
    description: 'Koordinat polygon dalam format GeoJSON',
    type: 'array',
  })
  coordinates!: number[][][];
}

class PropertiesDto {
  @ApiProperty({ example: 'uuid-location-id' })
  id!: string;

  @ApiProperty({ example: 'Mall SKA Pekanbaru' })
  name!: string;

  @ApiProperty({ example: 'Mall terbesar di Pekanbaru' })
  description!: string;
}

export class LocationGeoJSONResponseDto {
  @ApiProperty({ example: 'Feature' })
  type!: string;

  @ApiProperty({ type: GeometryDto })
  geometry!: GeometryDto;

  @ApiProperty({ type: PropertiesDto })
  properties!: PropertiesDto;
}
