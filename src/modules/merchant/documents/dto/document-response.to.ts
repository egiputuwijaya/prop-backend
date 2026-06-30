import { ApiProperty } from '@nestjs/swagger';

export class DocumentResponseDto {
  @ApiProperty({ example: 'doc-1' })
  id!: string;

  @ApiProperty({ example: 'Surat Izin Usaha' })
  title!: string;

  @ApiProperty({
    example: 'https://your-domain.com/files/doc.pdf',
    description: 'URL file dokumen',
  })
  fileUrl!: string;

  @ApiProperty({
    example: '2026-04-20T10:00:00.000Z',
    description: 'Tanggal diterbitkan (ISO string)',
  })
  issuedAt!: Date;

  @ApiProperty({
    description: 'User pemilik dokumen',
    type: 'object',
    properties: {
      id: {
        type: 'string',
        example: 'user-1',
      },
      email: {
        type: 'string',
        example: 'user@mail.com',
      },
    },
  })
  user!: {
    id: string;
    email: string;
  };
}
