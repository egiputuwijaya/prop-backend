import {
  Controller,
  Get,
  Param,
  UseGuards,
  Res,
  Query,
  BadRequestException,
  Post,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Body,
  NotFoundException,
} from '@nestjs/common';

import * as path from 'path';
import * as fs from 'fs';

import { DocumentService } from '../services/document.service';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { Roles } from 'src/common/decorators/roles.decorator';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import type { Response } from 'express';
import { DocumentType } from 'src/common/enums/merchant/document-types.enum';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiResponse,
} from '@nestjs/swagger';
import { DocumentResponseDto } from '../dto/document-response.to';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documentService: DocumentService) {}

  // =========================
  // AMBIL SEMUA DOCUMENTS (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get()
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get All Documents (ADMIN)',
    description: `
Mengambil semua dokumen beserta user pemiliknya.

- Data diurutkan berdasarkan issuedAt DESC (terbaru dulu)
- Include relasi user
`,
  })
  @ApiResponse({
    status: 200,
    description: 'List of documents retrieved successfully',
    type: DocumentResponseDto,
    isArray: true,
    schema: {
      example: [
        {
          id: 'doc-1',
          title: 'Surat Izin Usaha',
          fileUrl: 'https://your-domain.com/files/doc.pdf',
          issuedAt: '2026-04-20T10:00:00.000Z',
          user: {
            id: 'user-1',
            email: 'user@mail.com',
          },
        },
      ],
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden (ADMIN only)',
  })
  async getAll() {
    return this.documentService.getAllDocuments();
  }

  // =========================
  // EXPORT CSV (ADMIN)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get('export')
  @ApiBearerAuth()
  @ApiProduces('text/csv')
  @ApiOperation({
    summary: 'Export Documents to CSV (ADMIN)',
    description: `
Endpoint untuk mengunduh data dokumen dalam format CSV.

📌 Cara kerja:
- Data diambil berdasarkan tipe dokumen (type)
- Data termasuk:
  - ID dokumen
  - Nomor surat
  - Nama dokumen
  - Email user
- File akan otomatis ter-download oleh browser

📌 Format file:
CSV (Comma Separated Values)

📌 Nama file:
documents-{type}-{timestamp}.csv
Contoh:
documents-INVOICE-1713600000000.csv
`,
  })
  @ApiQuery({
    name: 'type',
    required: true,
    enum: DocumentType,
    description: 'Tipe dokumen yang ingin di-export',
    example: 'INVOICE',
  })
  @ApiResponse({
    status: 200,
    description: 'CSV file berhasil di-generate dan dikirim',
    schema: {
      type: 'string',
      format: 'binary',
      example: `
ID,Nomor Surat,Nama,Email
"doc-1","INV-001","Invoice April","user@mail.com"
"doc-2","INV-002","Invoice Mei","user2@mail.com"
    `,
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid document type',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden (ADMIN only)',
  })
  async exportCSV(@Query('type') type: DocumentType, @Res() res: Response) {
    if (!Object.values(DocumentType).includes(type)) {
      throw new BadRequestException('Invalid document type');
    }

    const { stream, filename } = await this.documentService.exportCSV(type);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    stream.pipe(res);
  }

  // =========================
  // AMBIL DETAIL DOCUMENT
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get(':id')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get Document by ID (ADMIN)',
    description: `
Mengambil detail satu dokumen berdasarkan ID.

📌 Behavior:
- Jika ID ditemukan → return data dokumen + user
- Jika tidak ditemukan → error 404

📌 Data yang dikembalikan:
- Informasi dokumen
- Relasi user pemilik dokumen
`,
  })
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    description: 'ID dokumen',
    example: 'doc-123',
  })
  @ApiResponse({
    status: 200,
    description: 'Document retrieved successfully',
    type: DocumentResponseDto,
    schema: {
      example: {
        id: 'doc-123',
        title: 'Surat Izin Usaha',
        fileUrl: 'https://your-domain.com/files/doc.pdf',
        issuedAt: '2026-04-20T10:00:00.000Z',
        user: {
          id: 'user-1',
          email: 'user@mail.com',
        },
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden (ADMIN only)',
  })
  async getById(@Param('id') id: string) {
    return this.documentService.getDocumentById(id);
  }

  // =========================
  // VIEW / DOWNLOAD PDF (SECURE)
  // =========================
  @UseGuards(MerchantJwtAuthGuard, RolesGuard)
  @Roles(RoleEnum.ADMIN)
  @Get(':id/file')
  @ApiBearerAuth()
  @ApiProduces('application/pdf')
  @ApiOperation({
    summary: 'Download Document PDF (ADMIN)',
    description: `
Mengunduh file PDF dari dokumen berdasarkan ID.

📌 Behavior:
- Jika dokumen ditemukan → file PDF akan dikirim
- Jika dokumen tidak ditemukan → 404
- Jika file PDF tidak ada di server → 404

📌 Lokasi file:
Server menyimpan file di folder private (tidak public access)

📌 Response:
Binary file (PDF), bukan JSON
`,
  })
  @ApiParam({
    name: 'id',
    type: String,
    required: true,
    description: 'ID dokumen',
    example: 'doc-123',
  })
  @ApiResponse({
    status: 200,
    description: 'PDF file berhasil dikirim',
    schema: {
      type: 'string',
      format: 'binary',
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Document not found / PDF file not found',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden (ADMIN only)',
  })
  async getFile(@Param('id') id: string, @Res() res: Response) {
    const filePath = await this.documentService.getDocumentPdfPath(id);
    return res.sendFile(filePath);
  }

  // =========================
  //  PRIVATE UPLOAD (KTP/NIB)
  // =========================
  @Post('upload-private')
  @UseGuards(MerchantJwtAuthGuard)
  @UseInterceptors(FileInterceptor('file'))
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload Private Document (Authenticated)',
    description: `
Upload file ke server (private storage).

📌 Validasi:
- Maksimal ukuran file: 1MB
- Format file: jpeg, jpg, png
- Wajib lolos captcha (jika diaktifkan)

📌 Storage:
File disimpan di folder private (tidak bisa diakses langsung via URL)

📌 Response:
Mengembalikan nama file yang tersimpan di server
`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File gambar (jpeg/jpg/png, max 1MB)',
        },
        captchaToken: {
          type: 'string',
          description: 'Token captcha (opsional, tergantung konfigurasi)',
          example: '03AFcWeA...',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'File berhasil di-upload',
    schema: {
      example: {
        fileName: 'abc123.jpg',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'File tidak valid / captcha gagal',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized',
  })
  uploadPrivate(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 }),
          new FileTypeValidator({
            fileType: /(jpeg|jpg|png)$/i,
          }),
        ],
      }),
    )
    file: Express.Multer.File,

    @Body('type') type: 'ktp' | 'nib',
    @Body('captchaToken') captchaToken?: string,
  ) {
    return this.documentService.secureUploadPrivate(file, type, captchaToken);
  }

  // =========================
  // PUBLIC UPLOAD (LOGO/PRODUK)
  // =========================
  @Post('upload-public')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Upload Public File',
    description: `
Upload file ke public storage (tanpa autentikasi).

📌 Validasi:
- Maksimal ukuran file: 1MB
- Format file: jpeg, jpg, png, webp
- Bisa menggunakan captcha (opsional, tergantung konfigurasi)

📌 Perbedaan dengan upload-private:
- File public → bisa diakses langsung (URL)
- Tidak perlu login

📌 Response:
Mengembalikan nama file yang tersimpan
`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'File gambar (jpeg/jpg/png/webp, max 1MB)',
        },
        captchaToken: {
          type: 'string',
          description: 'Token captcha (opsional)',
          example: '03AFcWeA...',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'File berhasil di-upload',
    schema: {
      example: {
        fileName: 'public-abc123.webp',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'File tidak valid / captcha gagal',
  })
  uploadPublic(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 1024 * 1024 }), // 1MB
          new FileTypeValidator({
            fileType: /(jpeg|jpg|png|webp)$/i,
          }),
        ],
      }),
    )
    file: Express.Multer.File,

    @Body('captchaToken') captchaToken?: string,
  ) {
    return this.documentService.secureUploadPublic(file, captchaToken);
  }

  // =========================
  // MENAMPILKAN PREVIEW GAMBAR YANG NANTINYA PRIVATE
  // =========================
  @Get('private/:type/:filename')
  getPrivateFile(
    @Param('type') type: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    if (filename.includes('..')) {
      throw new BadRequestException('Invalid file');
    }

    const filePath = path.join(
      process.cwd(),
      'uploads_private',
      type,
      filename,
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('File not found');
    }

    return res.sendFile(filePath);
  }

  // =========================
  // MENAMPILKANP REVIEW GAMBAR YANG NANTINYA PUBLIC
  // ========================
  @Get('public/:filename')
  getPublicFile(@Param('filename') filename: string, @Res() res: Response) {
    const filePath = path.join(process.cwd(), 'documents_public', filename);
    return res.sendFile(filePath);
  }
}


