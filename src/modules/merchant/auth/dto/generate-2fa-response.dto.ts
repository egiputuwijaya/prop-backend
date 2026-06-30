import { ApiProperty } from '@nestjs/swagger';

export class Generate2FAResponseDto {
  @ApiProperty({
    description: 'QR Code dalam bentuk base64 (data URL)',
    example: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...',
  })
  qrCode!: string;

  @ApiProperty({
    description: 'Recovery codes untuk backup login',
    example: ['a1b2c3d4', 'e5f6g7h8', 'i9j0k1l2'],
    type: [String],
  })
  recoveryCodes!: string[];
}
