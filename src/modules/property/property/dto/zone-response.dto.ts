import { ApiProperty } from '@nestjs/swagger';

class CategoryDto {
  @ApiProperty({ example: 'uuid-category-id' })
  id!: string;

  @ApiProperty({ example: 'Food & Beverage' })
  name!: string;
}

export class ZoneResponseDto {
  @ApiProperty({ example: 'uuid-zone-id' })
  id!: string;

  @ApiProperty({ example: 'Zona A' })
  name!: string;

  @ApiProperty({ example: 'Zona khusus makanan' })
  description!: string;

  @ApiProperty({
    example: 'uuid-location-id',
    description: 'Relasi ke lokasi',
  })
  locationId!: string;

  @ApiProperty({
    type: [CategoryDto],
    description: 'Kategori yang diperbolehkan di zona ini',
  })
  categories!: CategoryDto[];
}
