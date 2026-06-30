import { ApiProperty } from '@nestjs/swagger';

export class DeleteZoneResponseDto {
  @ApiProperty({
    example: [],
    description: 'Raw result dari database (biasanya kosong)',
    type: [Object],
  })
  raw!: any[];

  @ApiProperty({
    example: 1,
    description: 'Jumlah data yang terhapus',
  })
  affected?: number;
}
