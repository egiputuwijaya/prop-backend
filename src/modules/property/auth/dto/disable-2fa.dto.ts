import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class Disable2FADto {
  @ApiProperty({
    example: 'password123',
    description: 'Password akun untuk konfirmasi',
  })
  @IsString()
  password!: string;

  @ApiProperty({
    example: '123456',
    description: 'Kode OTP 6 digit dari authenticator',
  })
  @IsString()
  @Length(6, 6, { message: 'OTP harus 6 digit' })
  otp!: string;
}
