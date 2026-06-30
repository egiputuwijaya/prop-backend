import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as path from 'path';
import * as fs from 'fs';

import {
  PropertyPannellum,
  PannellumUploader,
} from '../entities/property-pannellum.entity';
import { Property } from '../entities/property.entity';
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
    @InjectRepository(PropertyPannellum, 'property')
    private readonly pannellumRepo: Repository<PropertyPannellum>,

    @InjectRepository(Property, 'property')
    private readonly propertyRepo: Repository<Property>,

    private readonly moilConverter: MoilConverterService,
  ) {}

  async list(propertyId: string) {
    return this.pannellumRepo.find({
      where: {
        property: {
          id: propertyId,
        },
      },

      order: {
        order: 'ASC',
      },
    });
  }

  async create(
    propertyId: string,
    filename: string,
    label: string,
    uploader: PannellumUploader,
    moilOptions?: MoilConversionOptions,
  ) {
    const property = await this.propertyRepo.findOne({
      where: {
        id: propertyId,
      },

      relations: {
        pannellums: true,
      },
    });

    if (!property) {
      throw new NotFoundException('Properti tidak ditemukan');
    }

    // ================= BATAS MAKSIMAL 5 PANNELLUM =================
    const MAX_PANNELLUMS = 5;
    if ((property.pannellums?.length ?? 0) >= MAX_PANNELLUMS) {
      throw new BadRequestException(
        `Maksimal ${MAX_PANNELLUMS} foto panorama per property`,
      );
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
      (property.pannellums?.reduce((max, p) => Math.max(max, p.order), -1) ?? -1) +
      1;

    // ================= CREATE =================

    const pannellum = this.pannellumRepo.create({
      property: {
        id: propertyId,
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
