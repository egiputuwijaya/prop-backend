import { IsEmail } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestResetPasswordDto {
  @ApiProperty({
    example: 'wijayahebat7@gmail.com',
    description: 'Email User yang sudah pernah terdaftar',
  })
  @IsEmail()
  email!: string;
}
