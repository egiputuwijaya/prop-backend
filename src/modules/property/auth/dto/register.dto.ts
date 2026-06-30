import {
  IsEmail,
  IsString,
  MinLength,
  Matches,
  IsEnum,
  MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({
    example: 'Nia',
    description: 'Nama lengkap user',
  })
  @IsString()
  name!: string;

  @ApiProperty({
    example: 'halokamu@gmail.com',
    description: 'Email user',
  })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: '08123456789',
    description: 'Nomor HP user (diawali 08, max 15 digit)',
  })
  @IsString()
  @Matches(/^08[0-9]{8,13}$/, {
    message: 'Nomor HP harus diawali 08, hanya angka, dan panjang 10-15 digit',
  })
  @MaxLength(15)
  phone!: string;

  @ApiProperty({
    example: 'Password123!',
    description:
      'Password minimal 8 karakter, harus mengandung huruf besar, kecil, angka, dan simbol',
    minLength: 8,
  })
  @IsString()
  @MinLength(8, {
    message: 'Password minimal 8 karakter',
  })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/, {
    message:
      'Password harus mengandung huruf besar, huruf kecil, angka, dan karakter khusus',
  })
  password!: string;

}
