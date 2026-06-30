import { ApiProperty } from '@nestjs/swagger';

export class UpdateLocationResponseDto {
  @ApiProperty({
    example: 'Location berhasil diupdate',
  })
  message!: string;
}
