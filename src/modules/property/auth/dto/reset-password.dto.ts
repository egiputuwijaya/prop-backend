import { IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Match } from 'src/common/decorators/match.decorator';

export class ResetPasswordDto {
  @ApiProperty({
    example: 'Password123!',
    description:
      'Password baru minimal 8 karakter, harus mengandung huruf besar, kecil, angka, dan simbol',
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

  @ApiProperty({
    example: 'Password123!',
    description: 'Konfirmasi password harus sama dengan password',
  })
  @IsString()
  @MinLength(8)
  @Match('password', {
    message: 'Konfirmasi password tidak sama',
  })
  confirmPassword!: string;

  @ApiProperty({
    example: 'token-dari-email',
    description: 'Token unik dari email reset password',
  })
  @IsString()
  token!: string;
}
