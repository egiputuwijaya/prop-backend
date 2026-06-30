import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsArray, IsEnum } from 'class-validator';

import { PropertyTypeEnum } from 'src/common/enums/property/property-type.enum';
import { PropertyAvailabilityEnum } from 'src/common/enums/property/property-availability.enum';
import { PropertyStatusEnum } from 'src/common/enums/property/property-status.enum';
import { RentalCategoryEnum } from 'src/common/enums/property/rental-category.enum';

export class UpdatePropertyByAdminDto {
  @ApiPropertyOptional({
    example: 'Apartemen Mawar Lt.5',
    description: 'Nama tampilan properti',
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({
    description: `
Koordinat polygon properti (format: [longitude, latitude])

⚠️ Minimal 3 titik
⚠️ Harus tetap berada dalam zona
⚠️ Tidak boleh overlap dengan properti lain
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
  @IsOptional()
  @IsArray()
  coordinates?: number[][];

  // ================= FIELD KHUSUS PROPERTY =================

  @ApiPropertyOptional({ enum: PropertyTypeEnum })
  @IsOptional()
  @IsEnum(PropertyTypeEnum)
  propertyType?: PropertyTypeEnum;

  @ApiPropertyOptional({ enum: PropertyAvailabilityEnum })
  @IsOptional()
  @IsEnum(PropertyAvailabilityEnum)
  availability?: PropertyAvailabilityEnum;

  @ApiPropertyOptional({ enum: PropertyStatusEnum })
  @IsOptional()
  @IsEnum(PropertyStatusEnum)
  status?: PropertyStatusEnum;

  @ApiPropertyOptional({ enum: RentalCategoryEnum, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(RentalCategoryEnum, { each: true })
  rentalCategories?: RentalCategoryEnum[];
}
