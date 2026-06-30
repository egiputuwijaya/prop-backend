import { ApiProperty } from '@nestjs/swagger';

export class ZoneListResponseDto {
  @ApiProperty({
    example: 'uuid-zone-id',
  })
  id!: string;

  @ApiProperty({
    example: 'Zona A',
  })
  name!: string;
}
