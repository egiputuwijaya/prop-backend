import { ApiProperty } from '@nestjs/swagger';

class GeometryDto {
  @ApiProperty({ example: 'Polygon' })
  type!: string;

  @ApiProperty({
    description: 'Koordinat polygon lokasi',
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

export class LocationGeoJSONListDto {
  @ApiProperty({ example: 'uuid-location-id' })
  id!: string;

  @ApiProperty({ example: 'Mall SKA Pekanbaru' })
  name!: string;

  @ApiProperty({ example: 'Mall terbesar di Pekanbaru' })
  description!: string;

  @ApiProperty({
    description: 'Geometry dalam format GeoJSON',
    type: GeometryDto,
  })
  geojson!: GeometryDto;
}
