import { ApiProperty } from '@nestjs/swagger';

export class CreateManyPropertyResponseDto {
  @ApiProperty({ example: 'uuid-property-id' })
  id!: string;

  @ApiProperty({ example: 'Properti Kopi A' })
  name!: string;

  @ApiProperty({ example: 'uuid-zone-id' })
  zoneId!: string;

  @ApiProperty({
    description: 'Geometry properti',
    example: {},
  })
  geometry: any;
}
