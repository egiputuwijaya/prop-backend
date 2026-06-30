import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';

import { PropertyTypeEnum } from 'src/common/enums/property/property-type.enum';
import { PropertyAvailabilityEnum } from 'src/common/enums/property/property-availability.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';

export class CreatePropertyDto {
  @ApiProperty({
    example: 'uuid-zone-id',
    description: 'ID zona tempat properti berada',
  })
  @IsString()
  zoneId!: string;

  @ApiProperty({
    description: `
Koordinat polygon properti (format: [longitude, latitude])

⚠️ Minimal 3 titik
⚠️ Akan otomatis dijadikan Polygon oleh backend
⚠️ Harus berada di dalam zona
`,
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

  // ================= FIELD KHUSUS PROPERTY =================

  @ApiPropertyOptional({
    example: 'Hotel Mawar',
    description: 'Nama bangunan / property',
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({
    enum: PropertyTypeEnum,
    description: 'Tipe properti (default: OTHER)',
  })
  @IsOptional()
  @IsEnum(PropertyTypeEnum)
  propertyType?: PropertyTypeEnum;

  @ApiPropertyOptional({
    enum: PropertyAvailabilityEnum,
    description: 'Status ketersediaan (default: INACTIVE)',
  })
  @IsOptional()
  @IsEnum(PropertyAvailabilityEnum)
  availability?: PropertyAvailabilityEnum;

  @ApiPropertyOptional({
    enum: RentalCategoryEnum,
    isArray: true,
    description: 'Kategori sewa (HOURLY/DAILY/MONTHLY/YEARLY)',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(RentalCategoryEnum, { each: true })
  rentalCategories?: RentalCategoryEnum[];
}
