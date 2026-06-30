import { ApiProperty } from '@nestjs/swagger';

export class KiosPerZoneDto {
  @ApiProperty({
    description: 'Nama zona',
    example: 'Zona A',
  })
  name!: string;

  @ApiProperty({
    description: 'Jumlah kios (hasil COUNT dari database, bisa berupa string)',
    example: '10',
    oneOf: [{ type: 'string' }, { type: 'number' }],
  })
  value!: string | number;
}
