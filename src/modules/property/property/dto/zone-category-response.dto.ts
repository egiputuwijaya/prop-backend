import { ApiProperty } from '@nestjs/swagger';

export class ZoneCategoryResponseDto {
  @ApiProperty({ example: 'uuid-category-id' })
  id!: string;

  @ApiProperty({ example: 'Food & Beverage' })
  name!: string;

  @ApiProperty({
    example: '2026-01-01T00:00:00.000Z',
  })
  createdAt!: string;

  @ApiProperty({
    example: '2026-01-02T00:00:00.000Z',
  })
  updatedAt!: string;
}
