import { ApiProperty } from '@nestjs/swagger';

export class Login2FAResponseDto {
  @ApiProperty({
    example: 'Login berhasil',
  })
  message!: string;
}
