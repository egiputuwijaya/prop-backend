import { ApiProperty } from '@nestjs/swagger';

export class DeletePropertyResponseDto {
  @ApiProperty({
    example: 'Property deleted successfully',
    description: 'Pesan hasil penghapusan properti',
  })
  message!: string;
}
