import { ApiProperty } from '@nestjs/swagger';

export class LocationResponseDto {
  @ApiProperty({
    example: 'uuid-location-id',
  })
  id!: string;

  @ApiProperty({
    example: 'Mall SKA Pekanbaru',
  })
  name!: string;

  @ApiProperty({
    example: 'Jl. Soekarno Hatta No.114',
  })
  address!: string;

  @ApiProperty({
    example: -0.5071,
    description: 'Latitude lokasi',
  })
  latitude!: number;

  @ApiProperty({
    example: 101.4478,
    description: 'Longitude lokasi',
  })
  longitude!: number;

  @ApiProperty({
    example: '2026-01-01T00:00:00.000Z',
  })
  createdAt!: string;

  @ApiProperty({
    example: '2026-01-02T00:00:00.000Z',
  })
  updatedAt!: string;
}
