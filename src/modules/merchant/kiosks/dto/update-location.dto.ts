import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString, IsBoolean } from 'class-validator';

export class UpdateLocationDto {
  @ApiPropertyOptional({
    example: 'Mall SKA Pekanbaru',
    description: 'Nama lokasi',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'Mall terbesar di Pekanbaru',
    description: 'Deskripsi lokasi',
  })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: [
      [101.4478, -0.5071],
      [101.448, -0.5072],
      [101.4482, -0.507],
    ],
    description: `
Koordinat polygon lokasi (format: [longitude, latitude])

⚠️ Minimal 3 titik
⚠️ Polygon akan otomatis ditutup oleh backend
`,
    type: 'array',
    items: {
      type: 'array',
      items: {
        type: 'number',
      },
    },
  })
  @IsOptional()
  @IsArray()
  coordinates?: number[][];

  @ApiPropertyOptional({
    example: false,
    description:
      'Force update meskipun ada zona di luar polygon (override validasi)',
  })
  @IsOptional()
  @IsBoolean()
  force?: boolean;
}
