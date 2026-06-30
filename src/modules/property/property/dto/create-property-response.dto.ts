import { ApiProperty } from '@nestjs/swagger';

export class CreatePropertyResponseDto {
  @ApiProperty({ example: 'uuid-property-id' })
  id!: string;

  @ApiProperty({ example: 'uuid-zone-id' })
  zoneId!: string;

  @ApiProperty({
    description: 'Geometry properti (format database / geo)',
    example: {},
  })
  geometry: any;
}
