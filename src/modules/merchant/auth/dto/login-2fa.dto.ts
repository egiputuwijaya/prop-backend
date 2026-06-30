import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class Login2FADto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description: 'Temporary token dari login sebelumnya',
  })
  @IsString()
  tempToken!: string;

  @ApiProperty({
    example: '123456',
    description: 'Kode OTP dari Google Authenticator',
  })
  @IsString()
  otp!: string;
}
