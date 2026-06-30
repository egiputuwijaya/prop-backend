import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

class PropertyItemDto {
  @ApiProperty({
    example: 'Properti Kopi A',
    description: 'Nama properti',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    description: 'Koordinat polygon properti',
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

export class CreateManyPropertyDto {
  @ApiProperty({
    example: 'uuid-zone-id',
    description: 'ID zona',
  })
  @IsString()
  zoneId!: string;

  @ApiProperty({
    type: [PropertyItemDto],
    description: 'Daftar properti yang akan dibuat',
  })
  @IsArray()
  properties!: PropertyItemDto[];
}
