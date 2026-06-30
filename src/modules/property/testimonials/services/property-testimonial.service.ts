import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PropertyTestimonial } from '../entities/property-testimonial.entity';
import { FileUploadService } from 'src/common/services/file-upload.service';

@Injectable()
export class PropertyTestimonialService {
  constructor(
    @InjectRepository(PropertyTestimonial, 'property')
    private readonly repo: Repository<PropertyTestimonial>,
    private readonly fileUpload: FileUploadService,
  ) {}

  private parseRating(v: unknown): number {
    const n = Math.floor(Number(v));
    if (!n || Number.isNaN(n)) return 5;
    return Math.min(5, Math.max(1, n));
  }

  private parseBool(v: unknown, fallback = true): boolean {
    if (v === undefined || v === null || v === '') return fallback;
    return v === true || v === 'true' || v === '1';
  }

  // =========================================================
  // ADMIN → CREATE
  // =========================================================
  async create(body: any, file?: Express.Multer.File) {
    const name = (body.name ?? '').trim();
    const message = (body.message ?? '').trim();

    if (name.length < 2) throw new BadRequestException('Nama wajib diisi');
    if (message.length < 10) {
      throw new BadRequestException('Pesan minimal 10 karakter');
    }

    const avatar = file ? this.fileUpload.saveFile(file, 'testimonials') : null;

    const testimonial = this.repo.create({
      name,
      job: body.job?.trim() || null,
      company: body.company?.trim() || null,
      message,
      avatar,
      rating: this.parseRating(body.rating),
      isPublished: this.parseBool(body.isPublished, true),
    });

    return this.repo.save(testimonial);
  }

  // =========================================================
  // ADMIN → LIST SEMUA
  // =========================================================
  findAll() {
    return this.repo.find({ order: { createdAt: 'DESC' } });
  }

  // =========================================================
  // PUBLIC → LIST YANG DIPUBLIKASIKAN
  // =========================================================
  findPublished() {
    return this.repo.find({
      where: { isPublished: true },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string) {
    const t = await this.repo.findOne({ where: { id } });
    if (!t) throw new NotFoundException('Testimonial tidak ditemukan');
    return t;
  }

  // =========================================================
  // ADMIN → UPDATE
  // =========================================================
  async update(id: string, body: any, file?: Express.Multer.File) {
    const t = await this.findOne(id);

    if (body.name !== undefined) {
      const name = (body.name ?? '').trim();
      if (name.length < 2) throw new BadRequestException('Nama wajib diisi');
      t.name = name;
    }
    if (body.message !== undefined) {
      const message = (body.message ?? '').trim();
      if (message.length < 10) {
        throw new BadRequestException('Pesan minimal 10 karakter');
      }
      t.message = message;
    }
    if (body.job !== undefined) t.job = body.job?.trim() || null;
    if (body.company !== undefined) t.company = body.company?.trim() || null;
    if (body.rating !== undefined) t.rating = this.parseRating(body.rating);
    if (body.isPublished !== undefined) {
      t.isPublished = this.parseBool(body.isPublished, t.isPublished);
    }

    if (file) {
      const old = t.avatar;
      t.avatar = this.fileUpload.saveFile(file, 'testimonials');
      this.fileUpload.deleteFile(old);
    }

    return this.repo.save(t);
  }

  // =========================================================
  // ADMIN → DELETE
  // =========================================================
  async remove(id: string) {
    const t = await this.findOne(id);
    this.fileUpload.deleteFile(t.avatar);
    await this.repo.remove(t);
    return { message: 'Testimonial berhasil dihapus' };
  }
}
