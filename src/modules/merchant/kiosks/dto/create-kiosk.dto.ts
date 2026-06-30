import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class CreateKioskDto {
  @ApiProperty({
    example: 'uuid-zone-id',
    description: 'ID zona tempat kios berada',
  })
  @IsString()
  zoneId!: string;

  @ApiProperty({
    description: `
Koordinat polygon kios (format: [longitude, latitude])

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
}
