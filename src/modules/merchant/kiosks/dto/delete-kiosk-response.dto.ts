import { ApiProperty } from '@nestjs/swagger';

export class DeleteKioskResponseDto {
  @ApiProperty({
    example: 'Kiosk deleted successfully',
    description: 'Pesan hasil penghapusan kios',
  })
  message!: string;
}
