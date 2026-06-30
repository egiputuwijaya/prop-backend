import { ApiProperty } from '@nestjs/swagger';

export class DeleteLocationResponseDto {
  @ApiProperty({
    example: 'deleted',
    description: 'Status penghapusan lokasi',
  })
  message!: string;
}
