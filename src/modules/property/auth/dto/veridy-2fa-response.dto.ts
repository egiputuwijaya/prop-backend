import { ApiProperty } from '@nestjs/swagger';

export class Verify2FAResponseDto {
  @ApiProperty({
    example: '2FA berhasil diaktifkan',
  })
  message!: string;

  @ApiProperty({
    description: 'Recovery codes untuk backup login',
    example: ['a1b2c3d4', 'e5f6g7h8'],
    type: [String],
  })
  recoveryCodes!: string[];
}
