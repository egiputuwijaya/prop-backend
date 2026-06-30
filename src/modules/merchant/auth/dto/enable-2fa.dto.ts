import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class Verify2FADto {
  @ApiProperty({
    example: '123456',
    description: 'Kode OTP dari Google Authenticator',
  })
  @IsString()
  otp!: string;
}
