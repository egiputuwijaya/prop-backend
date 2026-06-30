import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsArray, IsUUID } from 'class-validator';

export class UpdateZoneDto {
  @ApiPropertyOptional({
    example: 'Zona A Updated',
    description: 'Nama zona',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'Zona khusus makanan premium',
    description: 'Deskripsi zona',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 'uuid-location-id',
    description: 'ID lokasi (dibutuhkan untuk validasi overlap)',
  })
  @IsOptional()
  @IsString()
  locationId?: string;

  @ApiPropertyOptional({
    description: `
Koordinat polygon zona (format: [longitude, latitude])

⚠️ Minimal 3 titik
⚠️ Polygon akan otomatis ditutup oleh backend
⚠️ Tidak boleh overlap dengan zona lain
`,
    example: [
      [101.4478, -0.5071],
      [101.448, -0.5072],
      [101.4482, -0.507],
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

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  categoryIds?: string[];
}
