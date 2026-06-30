import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as path from 'path';
import * as fs from 'fs';

import {
  KioskApplication,
  KioskApplicationStatus,
} from 'src/modules/merchant/merchants/entities/kiosk-application.entity';
import { ProductPhoto } from 'src/modules/merchant/merchants/entities/product-photo.entity';

import { UpdateMyKioskDto } from '../dto/update-kiosk.dto';
import { Kiosk } from 'src/modules/merchant/kiosks/entities/kiosk.entity';

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const PRODUCT_PHOTOS_DIR = path.join(UPLOADS_ROOT, 'product-photos');

/** Extract filename dari logoUrl (mis. "http://localhost:3001/uploads/abc.png" → "abc.png") */
function extractLogoFilename(url: string | undefined | null): string | null {
  if (!url) return null;
  const match = url.match(/\/uploads\/([^\/?]+)$/);
  return match ? match[1] : null;
}

function safeUnlink(filePath: string, logger: Logger): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    logger.warn(`Gagal hapus file ${filePath}: ${err}`);
  }
}

@Injectable()
export class MerchantKioskService {
  private readonly logger = new Logger(MerchantKioskService.name);

  constructor(
    @InjectRepository(KioskApplication)
    private readonly kioskAppRepo: Repository<KioskApplication>,
    @InjectRepository(Kiosk)
    private readonly kioskRepo: Repository<Kiosk>,
    @InjectRepository(ProductPhoto)
    private readonly productPhotoRepo: Repository<ProductPhoto>,
  ) {}

  // ===============================
  // 1. LIST KIOS (APPROVED ONLY)
  // ===============================
  // async findMyKiosks(userId: string) {
  //   return this.kioskAppRepo.find({
  //     where: {
  //       user: { id: userId },
  //       status: KioskApplicationStatus.APPROVED,
  //     },
  //     relations: {
  //       kiosk: {
  //         zone: {
  //           location: true,
  //         },
  //       },

  //       category: true,

  //       productPhotos: true,
  //     },
  //     order: {
  //       approvedAt: 'DESC',
  //     },
  //   });
  // }

  async findMyKiosks(userId: string) {
    return this.kioskAppRepo.find({
      where: {
        user: { id: userId },

        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        // =========================
        // USER
        // =========================
        user: {
          merchantProfile: true,
        },

        // =========================
        // KIOSK
        // =========================
        kiosk: {
          zone: {
            location: true,
          },
        },

        // =========================
        // CATEGORY
        // =========================
        category: true,

        // =========================
        // PRODUCT PHOTOS
        // =========================
        productPhotos: true,
      },

      order: {
        approvedAt: 'DESC',
      },
    });
  }

  // ===============================
  // 2. DETAIL KIOS
  // ===============================
  // async findOneMyKiosk(id: string, userId: string) {
  //   const app = await this.kioskAppRepo.findOne({
  //     where: {
  //       id,
  //       user: { id: userId },
  //       status: KioskApplicationStatus.APPROVED,
  //     },
  //     relations: {
  //       kiosk: {
  //         zone: {
  //           location: true,
  //         },
  //       },

  //       category: true,

  //       productPhotos: true,
  //     },
  //   });

  //   if (!app) {
  //     throw new NotFoundException('Kiosk not found');
  //   }

  //   return app;
  // }

  async findOneMyKiosk(id: string, userId: string) {
    const app = await this.kioskAppRepo.findOne({
      where: {
        id,

        user: { id: userId },

        status: KioskApplicationStatus.APPROVED,
      },

      relations: {
        // =========================
        // USER
        // =========================
        user: {
          merchantProfile: true,
        },

        // =========================
        // KIOSK
        // =========================
        kiosk: {
          zone: {
            location: true,
          },

          // =========================
          // PANNELLUMS
          // =========================
          pannellums: true,
        },

        // =========================
        // CATEGORY
        // =========================
        category: true,

        // =========================
        // PRODUCT PHOTOS
        // =========================
        productPhotos: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Kiosk not found');
    }
    console.log(JSON.stringify(app, null, 2));
    return app;
  }

  // ===============================
  // 3. UPDATE KIOS (BUSINESS DATA)
  // ===============================
  async updateMyKiosk(id: string, userId: string, dto: UpdateMyKioskDto) {
    const app = await this.kioskAppRepo.findOne({
      where: {
        id,
        user: { id: userId },
        status: KioskApplicationStatus.APPROVED,
      },
      relations: {
        kiosk: true,
        productPhotos: true,
      },
    });

    if (!app) {
      throw new NotFoundException('Kiosk not found');
    }

    // ===== LOGO CASCADE DELETE =====
    // Jika logo berubah/dihapus, hapus file lama dari disk
    if (dto.logoUrl !== undefined && dto.logoUrl !== app.logoUrl) {
      const oldLogo = extractLogoFilename(app.logoUrl);
      if (oldLogo) {
        safeUnlink(path.join(UPLOADS_ROOT, oldLogo), this.logger);
      }
    }

    // ===== PRODUCT PHOTOS CASCADE DELETE =====
    // dto.productPhotos berupa array string (filePath) yang baru.
    // Photos lama yang tidak ada di list baru → hapus dari disk + DB
    if (dto.productPhotos !== undefined) {
      const newPaths = new Set(
        (dto.productPhotos as unknown as Array<string | { filePath: string }>)
          .map((p) => (typeof p === 'string' ? p : p?.filePath))
          .filter((p): p is string => !!p),
      );

      const toRemove =
        app.productPhotos?.filter((p) => !newPaths.has(p.filePath)) ?? [];

      for (const photo of toRemove) {
        safeUnlink(path.join(PRODUCT_PHOTOS_DIR, photo.filePath), this.logger);
      }

      if (toRemove.length > 0) {
        await this.productPhotoRepo.remove(toRemove);
      }
    }

    // ===== UPDATE BUSINESS DATA =====
    Object.assign(app, {
      businessName: dto.businessName ?? app.businessName,
      businessDescription: dto.description ?? app.businessDescription,
      openHour: dto.openTime ?? app.openHour,
      closeHour: dto.closeTime ?? app.closeHour,
      products: dto.products ?? app.products,
      facebook: dto.facebook ?? app.facebook,
      instagram: dto.instagram ?? app.instagram,
      tiktok: dto.tiktok ?? app.tiktok,
      logoUrl: dto.logoUrl ?? app.logoUrl,
    });

    // ===== UPDATE DISPLAY NAME (DI KIOSK) =====
    if (dto.displayName && app.kiosk) {
      app.kiosk.displayName = dto.displayName;
      await this.kioskRepo.save(app.kiosk);
    }

    return this.kioskAppRepo.save(app);
  }
}
