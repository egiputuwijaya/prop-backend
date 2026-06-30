import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

class KioskItemDto {
  @ApiProperty({
    example: 'Kios Kopi A',
    description: 'Nama kios',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'Koordinat polygon kios',
    example: [
      [101.4478, -0.5071],
      [101.4479, -0.5072],
      [101.448, -0.5071],
    ],
    type: 'array',
    items: {
      type: 'array',
      items: { type: 'number' },
    },
  })
  @IsArray()
  coordinates!: number[][];
}

export class CreateManyKioskDto {
  @ApiProperty({
    example: 'uuid-zone-id',
    description: 'ID zona',
  })
  @IsString()
  zoneId!: string;

  @ApiProperty({
    type: [KioskItemDto],
    description: 'Daftar kios yang akan dibuat',
  })
  @IsArray()
  kiosks!: KioskItemDto[];
}
