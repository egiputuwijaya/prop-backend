import { ApiProperty } from '@nestjs/swagger';

export class UpdateZoneResponseDto {
  @ApiProperty({
    example: true,
    description: 'Status update berhasil',
  })
  success!: boolean;
}
