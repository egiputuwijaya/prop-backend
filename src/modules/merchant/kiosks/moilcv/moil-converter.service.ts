import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import sharp from 'sharp';

import { MoilCV } from './MoilCV';
import { getCameraConfig } from './camera-configs';

export type MoilConversionResult = {
  filename: string;
  width: number;
  height: number;
};

@Injectable()
export class MoilConverterService {
  private readonly logger = new Logger(MoilConverterService.name);

  /**
   * Convert single fisheye → panoramaCar (8:3 aspect ratio) using MoilCV math.
   *
   * Flow (matches MoilWeb):
   *   1. Load fisheye, resize to camera calibration dimensions
   *   2. Generate panoramaCar remap tables at 8:3 output ratio
   *   3. Remap pixels → save as JPEG
   *   4. Pannellum displays as full equirectangular (haov=360, vaov=180 default)
   *
   * Alpha range, pivot, and flip are auto from camera config (cameraFov).
   */
  async convert(
    storageDir: string,
    filename: string,
    cameraConfigName: string,
    flipH: boolean = false,
    flipV: boolean = false,
  ): Promise<MoilConversionResult> {
    const config = getCameraConfig(cameraConfigName);
    if (!config) {
      throw new InternalServerErrorException(
        `Camera config "${cameraConfigName}" tidak ditemukan`,
      );
    }

    const inputPath = path.join(storageDir, filename);
    if (!fs.existsSync(inputPath)) {
      throw new InternalServerErrorException(
        'File pannellum tidak ditemukan untuk konversi',
      );
    }

    const ext = path.extname(filename) || '.jpg';
    const baseName = path.basename(filename, ext);
    const outputName = `${baseName}_moil_pannellum.jpg`;
    const outputPath = path.join(storageDir, outputName);

    // Auto-derive alpha_max from cameraFov (full lens FOV / 2)
    // For 220° lens → 110°, for 280° lens → 140°
    const alphaMaxVendor = config.cameraFov / 2;
    // Default pivot di optical axis (sama persis dengan MoilCV.js MoilWeb)
    const iCAlphaDeg = 0;
    const iCBetaDeg = 0;

    // Output dimensions: 8:3 aspect ratio
    // Width = cameraImageWidth, Height = Width * 3 / 8 (rounded to even)
    const outW = config.ImWidth;
    const outH = Math.floor((outW * 3) / 8 / 2) * 2;

    this.logger.log(
      `MoilCV panoramaCar | camera=${cameraConfigName} fov=${config.cameraFov}° alphaMax=${alphaMaxVendor}° out=${outW}x${outH} (8:3)`,
    );

    const moil = new MoilCV(
      config.name,
      config.cswidth,
      config.csheight,
      config.Icx,
      config.Icy,
      config.Ratio,
      config.ImWidth,
      config.ImHeight,
      config.calibRatio,
      config.Para0,
      config.Para1,
      config.Para2,
      config.Para3,
      config.Para4,
      config.Para5,
    );

    const { mapX, mapY } = moil.panoramaCar(
      alphaMaxVendor,
      iCAlphaDeg,
      iCBetaDeg,
      flipH,
      outW,
      outH,
    );

    // Resize input to calibration dimensions
    const inputBuffer = await sharp(inputPath)
      .resize(config.ImWidth, config.ImHeight, { fit: 'fill' })
      .raw()
      .toBuffer({ resolveWithObject: true });

    const inputData = inputBuffer.data;
    const inputChannels = inputBuffer.info.channels;
    const srcW = config.ImWidth;

    // Remap pixels into 8:3 output buffer (nearest-neighbor)
    const outChannels = 3;
    const outputData = Buffer.alloc(outW * outH * outChannels);

    for (let y = 0; y < outH; y++) {
      const mapXRow = mapX[y];
      const mapYRow = mapY[y];
      for (let x = 0; x < outW; x++) {
        const srcX = mapXRow[x];
        const srcY = mapYRow[x];
        const dstIdx = (y * outW + x) * outChannels;
        if (srcX >= 0 && srcY >= 0) {
          const srcIdx = (srcY * srcW + srcX) * inputChannels;
          outputData[dstIdx] = inputData[srcIdx];
          outputData[dstIdx + 1] = inputData[srcIdx + 1];
          outputData[dstIdx + 2] = inputData[srcIdx + 2];
        }
      }
    }

    let pipeline = sharp(outputData, {
      raw: { width: outW, height: outH, channels: outChannels },
    });
    if (flipV) {
      pipeline = pipeline.flip(); // vertical mirror
    }
    await pipeline.jpeg({ quality: 90 }).toFile(outputPath);

    if (!fs.existsSync(outputPath)) {
      throw new InternalServerErrorException(
        'MoilCV konversi gagal: output tidak terbentuk',
      );
    }

    try {
      fs.unlinkSync(inputPath);
    } catch (err) {
      this.logger.warn(`Gagal menghapus file fisheye original: ${err}`);
    }

    return { filename: outputName, width: outW, height: outH };
  }
}
