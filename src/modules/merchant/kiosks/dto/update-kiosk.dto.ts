import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsArray } from 'class-validator';

export class UpdateKioskByAdminDto {
  @ApiPropertyOptional({
    example: 'Warung Maju Jaya',
    description: 'Nama kios yang ditentukan oleh merchant',
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({
    description: `
Koordinat polygon kios (format: [longitude, latitude])

⚠️ Minimal 3 titik
⚠️ Harus tetap berada dalam zona
⚠️ Tidak boleh overlap dengan kios lain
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
}
