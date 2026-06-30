import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Readable } from 'stream';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

import { Document } from '../entities/document.entity';
import { DocumentSequence } from '../entities/document-sequence.entity';
import { DocumentType } from 'src/common/enums/merchant/document-types.enum';

@Injectable()
export class DocumentService {
  constructor(
    @InjectRepository(Document)
    private readonly documentRepo: Repository<Document>,

    @InjectRepository(DocumentSequence)
    private readonly sequenceRepo: Repository<DocumentSequence>,

    private readonly dataSource: DataSource,
  ) {}

  // =========================
  // GENERATE NOMOR SURAT
  // =========================
  async generateDocumentNumber(): Promise<string> {
    const year = new Date().getFullYear();

    return this.dataSource.transaction(async (manager) => {
      let sequence = await manager.findOne(DocumentSequence, {
        where: { year },
      });

      if (!sequence) {
        sequence = manager.create(DocumentSequence, {
          year,
          lastNumber: 1,
        });
      } else {
        sequence.lastNumber += 1;
      }

      await manager.save(sequence);

      const formattedNumber = String(sequence.lastNumber).padStart(3, '0');

      return `511 / ${formattedNumber} / Disperdagin / ${year}`;
    });
  }

  // =========================
  // SIMPAN PDF KE STORAGE
  // =========================
  async savePdf(buffer: Buffer, fileName?: string): Promise<string> {
    const folderPath = path.join(process.cwd(), 'documents_private');

    if (!fs.existsSync(folderPath)) {
      fs.mkdirSync(folderPath, { recursive: true });
    }

    const finalFileName = fileName || `document-${Date.now()}.pdf`;

    const filePath = path.join(folderPath, finalFileName);

    fs.writeFileSync(filePath, buffer);

    return finalFileName;
  }

  // =========================
  // BUAT ARSIP DOKUMEN
  // =========================
  async createDocument(params: {
    userId: string;
    name: string;
    issuedAt: Date;
    pdfBuffer: Buffer;
  }) {
    const number = await this.generateDocumentNumber();

    const safeNumber = number.replace(/[\/\s]+/g, '-');
    const pdfFileName = `${safeNumber}.pdf`;

    const savedPdfName = await this.savePdf(params.pdfBuffer, pdfFileName);

    const document = this.documentRepo.create({
      number,
      userId: params.userId,
      name: params.name,
      issuedAt: params.issuedAt,
      pdfUrl: savedPdfName,
      type: DocumentType.MERCHANT,
    });

    return await this.documentRepo.save(document);
  }

  // =========================
  // AMBIL SEMUA DOKUMEN
  // =========================
  async getAllDocuments() {
    return this.documentRepo.find({
      order: { issuedAt: 'DESC' },
      relations: {
        user: true,
      },
    });
  }

  // =========================
  // AMBIL DETAIL DOKUMEN
  // =========================
  async getDocumentById(id: string) {
    const document = await this.documentRepo.findOne({
      where: { id },
      relations: {
        user: true,
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  // =========================
  // DAPATKAN PATH PDF
  // =========================
  async getDocumentPdfPath(id: string): Promise<string> {
    const document = await this.getDocumentById(id);

    const filePath = path.join(
      process.cwd(),
      'documents_private',
      document.pdfUrl,
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('PDF file not found');
    }

    return filePath;
  }

  // =========================
  // EXPORT CSV
  // =========================
  async exportCSV(type: DocumentType) {
    const rows = await this.dataSource.query(
      `
      SELECT 
        d.id,
        d.number,
        d.name,
        u.email
      FROM documents d
      LEFT JOIN users u ON u.id = d.user_id
      WHERE d.type = $1
      ORDER BY d."createdAt" DESC
      `,
      [type],
    );

    const headers = ['ID', 'Nomor Surat', 'Nama', 'Email'];

    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        [r.id, r.number, r.name, r.email]
          .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(','),
      ),
    ];

    const csvString = csvRows.join('\n');

    return {
      stream: Readable.from([csvString]),
      filename: `documents-${type}-${Date.now()}.csv`,
    };
  }

  // ===============================
  // HELPER: CAPTCHA
  // ===============================
  private async verifyCaptcha(token?: string) {
    if (!token) return;

    const res = await fetch(`https://www.google.com/recaptcha/api/siteverify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `secret=${process.env.RECAPTCHA_SECRET}&response=${token}`,
    });

    const data = await res.json();

    if (!data.success) {
      throw new BadRequestException('Captcha failed');
    }
  }

  // ===============================
  // HELPER: VALIDASI FILE
  // ===============================
  private isValidImage(file: Express.Multer.File): boolean {
    const buffer = file.buffer;

    if (buffer[0] === 0xff && buffer[1] === 0xd8) return true;
    if (buffer[0] === 0x89 && buffer[1] === 0x50) return true;

    if (
      buffer.slice(0, 4).toString() === 'RIFF' &&
      buffer.slice(8, 12).toString() === 'WEBP'
    )
      return true;

    return false;
  }

  private saveFile(file: Express.Multer.File, folder: string) {
    if (!this.isValidImage(file)) {
      throw new BadRequestException('Invalid image file');
    }

    const uploadPath = path.join(process.cwd(), folder);

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const fileName = `${uuidv4()}${ext}`;
    const filePath = path.join(uploadPath, fileName);

    fs.writeFileSync(filePath, file.buffer);

    return fileName;
  }

  // ===============================
  // PRIVATE UPLOAD
  // ===============================
  async secureUploadPrivate(
    file: Express.Multer.File,
    type: 'ktp' | 'nib',
    captchaToken?: string,
  ) {
    if (!file) throw new BadRequestException('File tidak ditemukan');

    if (captchaToken) {
      await this.verifyCaptcha(captchaToken);
    }

    const fileName = this.saveFile(file, `uploads_private/${type}`);

    console.log('FILE SAVED:', fileName);

    return { fileName };
  }

  // ===============================
  // PUBLIC UPLOAD
  // ===============================
  async secureUploadPublic(file: Express.Multer.File, captchaToken?: string) {
    if (!file) throw new BadRequestException('File tidak ditemukan');

    await this.verifyCaptcha(captchaToken);

    const fileName = this.saveFile(file, 'uploads');

    const baseUrl =
      process.env.APP_URL || `http://localhost:${process.env.PORT || 3001}`;

    return {
      url: `${baseUrl}/uploads/${fileName}`,
    };
  }
}
