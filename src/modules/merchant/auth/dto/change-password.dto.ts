import { IsString, MinLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Match } from 'src/common/decorators/match.decorator';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'PasswordLama123!',
    description: 'Password user saat ini',
  })
  @IsString()
  currentPassword!: string;

  @ApiProperty({
    example: 'PasswordBaru123!',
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
  newPassword!: string;

  @ApiProperty({
    example: 'PasswordBaru123!',
    description: 'Konfirmasi password harus sama dengan password baru',
  })
  @IsString()
  @MinLength(8)
  @Match('newPassword', {
    message: 'Konfirmasi password tidak sama',
  })
  confirmPassword!: string;
}
