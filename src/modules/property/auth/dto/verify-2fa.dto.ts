import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class Verify2FADto {
  @ApiProperty({
    example: '123456',
    description: 'Kode OTP dari Google Authenticator / Authy',
  })
  @IsString()
  @Length(6, 6, { message: 'OTP harus 6 digit' })
  otp!: string;
}
