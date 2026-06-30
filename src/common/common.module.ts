import { Module } from '@nestjs/common';
import { MailService } from './services/mail.service';
import { PdfService } from './services/pdf.service';
import { FileUploadService } from './services/file-upload.service';
import { QrService } from './services/qr.service';

@Module({
  providers: [MailService, PdfService, FileUploadService, QrService],
  exports: [MailService, PdfService, FileUploadService, QrService],
})
export class CommonModule {}
