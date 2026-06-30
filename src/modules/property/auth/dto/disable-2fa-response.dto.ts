import { ApiProperty } from '@nestjs/swagger';

export class Disable2FAResponseDto {
  @ApiProperty({
    example: '2FA berhasil dinonaktifkan',
  })
  message!: string;
}
