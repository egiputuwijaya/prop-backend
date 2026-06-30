import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';

import { MerchantProfile } from '../entities/merchant-profile.entity';
import { User } from 'src/modules/merchant/auth/entities/user.entity';

import { randomUUID } from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MerchantService {
  constructor() {}

  // ===============================
  // HELPER: SAVE FILE
  // ===============================
  private saveFile(file: Express.Multer.File, folder: string) {
    if (!this.isValidImage(file)) {
      throw new BadRequestException('Invalid image file');
    }

    const uploadPath = path.join(process.cwd(), 'uploads_private', folder);

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const fileName = `${randomUUID()}${ext}`;
    const filePath = path.join(uploadPath, fileName);

    fs.writeFileSync(filePath, file.buffer);

    return `${folder}/${fileName}`;
  }

  // ===============================
  // HELPER: CAPTCHA
  // ===============================
  private async verifyCaptcha(token: string) {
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
  // HELPER: MAGIC NUMBER CHECK
  // ===============================
  private isValidImage(file: Express.Multer.File): boolean {
    const buffer = file.buffer;

    if (buffer[0] === 0xff && buffer[1] === 0xd8) return true; // JPEG
    if (buffer[0] === 0x89 && buffer[1] === 0x50) return true; // PNG

    return false;
  }
}
