import { ApiProperty } from '@nestjs/swagger';

export class UpdatePropertyResponseDto {
  @ApiProperty({
    example: [],
    description: 'Raw result dari database',
    type: [Object],
  })
  raw!: any[];

  @ApiProperty({
    example: 1,
    description: 'Jumlah data yang terupdate',
  })
  affected!: number;
}
