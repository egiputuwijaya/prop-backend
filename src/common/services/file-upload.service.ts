import { BadRequestException, Injectable } from '@nestjs/common';

import * as fs from 'fs';
import * as path from 'path';

import { randomUUID } from 'crypto';

@Injectable()
export class FileUploadService {
  // =========================================================
  // SAVE FILE
  // =========================================================

  saveFile(file: Express.Multer.File, folder: string) {
    // =========================================================
    // VALIDATE IMAGE
    // =========================================================

    if (!this.isValidImage(file)) {
      throw new BadRequestException('Invalid image file');
    }

    // =========================================================
    // CREATE DIRECTORY
    // =========================================================

    const uploadPath = path.join(process.cwd(), 'uploads_private', folder);

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, {
        recursive: true,
      });
    }

    // =========================================================
    // GENERATE FILE NAME
    // =========================================================

    const ext = path.extname(file.originalname).toLowerCase();

    const fileName = `${randomUUID()}${ext}`;

    const filePath = path.join(uploadPath, fileName);

    // =========================================================
    // SAVE FILE
    // =========================================================

    fs.writeFileSync(filePath, file.buffer);

    // =========================================================
    // RETURN RELATIVE PATH
    // =========================================================

    return `${folder}/${fileName}`;
  }

  // =========================================================
  // DELETE FILE (best-effort, abaikan error)
  // =========================================================

  deleteFile(relativePath?: string | null) {
    if (!relativePath) return;
    try {
      const full = path.join(process.cwd(), 'uploads_private', relativePath);
      if (fs.existsSync(full)) {
        fs.unlinkSync(full);
      }
    } catch {
      // ignore filesystem errors
    }
  }

  // =========================================================
  // VALIDATE IMAGE
  // =========================================================

  private isValidImage(file: Express.Multer.File): boolean {
    const buffer = file.buffer;

    // JPEG
    if (buffer[0] === 0xff && buffer[1] === 0xd8) {
      return true;
    }

    // PNG
    if (buffer[0] === 0x89 && buffer[1] === 0x50) {
      return true;
    }

    return false;
  }
}
