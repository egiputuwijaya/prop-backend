import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class RequestChangeEmailDto {
  @ApiProperty({
    example: 'newemail@example.com',
    description: 'Email baru yang akan digunakan',
  })
  @IsEmail()
  email!: string;
}
