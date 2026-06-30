import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as path from 'path';
import * as fs from 'fs';

import {
  KioskPannellum,
  PannellumUploader,
} from '../entities/kiosk-pannellum.entity';
import { Kiosk } from '../entities/kiosk.entity';
import { MoilConverterService } from '../moilcv/moil-converter.service';

const PANNELLUM_STORAGE_DIR = path.resolve(
  process.cwd(),
  'uploads',
  'pannellums',
);

export type MoilConversionOptions = {
  cameraConfig: string;
  flipH?: boolean;
  flipV?: boolean;
};

@Injectable()
export class PannellumService {
  constructor(
    @InjectRepository(KioskPannellum)
    private readonly pannellumRepo: Repository<KioskPannellum>,

    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,

    private readonly moilConverter: MoilConverterService,
  ) {}

  async list(kioskId: string) {
    return this.pannellumRepo.find({
      where: {
        kiosk: {
          id: kioskId,
        },
      },

      order: {
        order: 'ASC',
      },
    });
  }

  async create(
    kioskId: string,
    filename: string,
    label: string,
    uploader: PannellumUploader,
    moilOptions?: MoilConversionOptions,
  ) {
    const kiosk = await this.kioskRepo.findOne({
      where: {
        id: kioskId,
      },

      relations: {
        pannellums: true,
      },
    });

    if (!kiosk) {
      throw new NotFoundException('Kios tidak ditemukan');
    }

    let finalFilename: string;

    // ================= FULL SPHERE DEFAULT =================

    const haov = 360;

    const vaov = 180;

    const voffset = 0;

    // ================= MOIL CONVERSION =================

    if (moilOptions) {
      const result = await this.moilConverter.convert(
        PANNELLUM_STORAGE_DIR,
        filename,
        moilOptions.cameraConfig,
        moilOptions.flipH ?? false,
        moilOptions.flipV ?? false,
      );

      finalFilename = result.filename;
    } else {
      finalFilename = filename;
    }

    // ================= ORDER =================

    const nextOrder =
      (kiosk.pannellums?.reduce((max, p) => Math.max(max, p.order), -1) ?? -1) +
      1;

    // ================= CREATE =================

    const pannellum = this.pannellumRepo.create({
      kiosk: {
        id: kioskId,
      } as any,

      filePath: finalFilename,

      label: (label || 'Tampak Utama').slice(0, 100),

      order: nextOrder,

      uploadedBy: uploader,

      haov,

      vaov,

      voffset,
    });

    return this.pannellumRepo.save(pannellum);
  }

  async updateLabel(pannellumId: string, label: string) {
    const pannellum = await this.pannellumRepo.findOne({
      where: {
        id: pannellumId,
      },
    });

    if (!pannellum) {
      throw new NotFoundException('Pannellum tidak ditemukan');
    }

    if (!label || !label.trim()) {
      throw new BadRequestException('Label tidak boleh kosong');
    }

    pannellum.label = label.trim().slice(0, 100);

    return this.pannellumRepo.save(pannellum);
  }

  async remove(pannellumId: string) {
    const pannellum = await this.pannellumRepo.findOne({
      where: {
        id: pannellumId,
      },
    });

    if (!pannellum) {
      throw new NotFoundException('Pannellum tidak ditemukan');
    }

    // ================= DELETE FILE =================

    if (pannellum.filePath) {
      const filePath = path.join(PANNELLUM_STORAGE_DIR, pannellum.filePath);

      try {
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch {
        // ignore filesystem errors
      }
    }

    // ================= DELETE DB =================

    await this.pannellumRepo.remove(pannellum);

    return {
      message: 'Pannellum dihapus',
    };
  }
}
