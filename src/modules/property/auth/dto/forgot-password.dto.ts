import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({
    example: 'wijayahebat7@gmail.com',
    description: 'Email Pengguna yang dirasa terdaftar',
  })
  @IsEmail()
  email!: string;
}
