import { ApiProperty } from '@nestjs/swagger';

class UserStatsDto {
  @ApiProperty({
    description: 'Total semua user',
    example: 100,
  })
  total!: number;

  @ApiProperty({
    description: 'Jumlah user role MERCHANT',
    example: 30,
  })
  merchant!: number;

  @ApiProperty({
    description: 'Jumlah user role PUBLIC',
    example: 70,
  })
  public!: number;
}

export class DashboardStatsDto {
  @ApiProperty({
    description: 'Total lokasi',
    example: 5,
  })
  locations!: number;

  @ApiProperty({
    description: 'Total zona',
    example: 12,
  })
  zones!: number;

  @ApiProperty({
    description: 'Total kios',
    example: 40,
  })
  kios!: number;

  @ApiProperty({
    type: UserStatsDto,
    description: 'Statistik user',
  })
  users!: UserStatsDto;
}
