import { ApiProperty } from '@nestjs/swagger';

class LocationDto {
  @ApiProperty({ example: 'uuid-location-id' })
  id!: string;

  @ApiProperty({ example: 'Mall SKA Pekanbaru' })
  name!: string;
}

class ZoneDto {
  @ApiProperty({ example: 'uuid-zone-id' })
  id!: string;

  @ApiProperty({ example: 'Zona A' })
  name!: string;

  @ApiProperty({ type: LocationDto })
  location!: LocationDto;
}

export class PropertyResponseDto {
  @ApiProperty({ example: 'uuid-property-id' })
  id!: string;

  @ApiProperty({ example: 'Properti Kopi Mantap' })
  name!: string;

  @ApiProperty({
    description: 'Geometry properti',
    example: {},
  })
  geometry: any;

  @ApiProperty({ type: ZoneDto })
  zone!: ZoneDto;

  @ApiProperty({
    example: '2026-01-01T00:00:00.000Z',
  })
  createdAt!: string;
}
