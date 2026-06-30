/**
 * TypeScript port of MoilCV.js from MoilWeb.
 * Source: D:/MoilWeb/src/pages/solution/utils/MoilCV.js
 *
 * Provides the MoilCam anti-distortion model for fisheye conversion.
 * Returns remap tables (mapX, mapY) that say: for each output pixel (y, x),
 * sample input image at coordinate (mapX[y][x], mapY[y][x]).
 *
 * The actual pixel remap is done with `sharp` in moil-converter.service.ts.
 */

export type RemapTables = {
  mapX: number[][];
  mapY: number[][];
  outWidth: number;
  outHeight: number;
};

export class MoilCV {
  cameraName: string;
  cameraSensorWidth: number;
  cameraSensorHeight: number;
  cameraIcx: number;
  cameraIcy: number;
  cameraRatio: number;
  cameraImageWidth: number;
  cameraImageHeight: number;
  cameraCalibrationRatio: number;
  cameraPara0: number;
  cameraPara1: number;
  cameraPara2: number;
  cameraPara3: number;
  cameraPara4: number;
  cameraPara5: number;
  alphaToRhoTable: number[] = [];
  rhoToAlphaTable: number[] = [];

  constructor(
    name: string,
    cswidth: number,
    csheight: number,
    Icx: number,
    Icy: number,
    Ratio: number,
    ImWidth: number,
    ImHeight: number,
    calibRatio: number,
    Para0: number,
    Para1: number,
    Para2: number,
    Para3: number,
    Para4: number,
    Para5: number,
  ) {
    this.cameraName = name;
    this.cameraSensorWidth = cswidth;
    this.cameraSensorHeight = csheight;
    this.cameraIcx = Icx;
    this.cameraIcy = Icy;
    this.cameraRatio = Ratio;
    this.cameraImageWidth = ImWidth;
    this.cameraImageHeight = ImHeight;
    this.cameraCalibrationRatio = calibRatio;
    this.cameraPara0 = Para0;
    this.cameraPara1 = Para1;
    this.cameraPara2 = Para2;
    this.cameraPara3 = Para3;
    this.cameraPara4 = Para4;
    this.cameraPara5 = Para5;
    this.initAlphaRhoTable();
  }

  private initAlphaRhoTable(): void {
    for (let i = 0; i < 1800; i++) {
      const alpha = (i / 10) * (Math.PI / 180);
      const rhoValue =
        (this.cameraPara0 * Math.pow(alpha, 6) +
          this.cameraPara1 * Math.pow(alpha, 5) +
          this.cameraPara2 * Math.pow(alpha, 4) +
          this.cameraPara3 * Math.pow(alpha, 3) +
          this.cameraPara4 * Math.pow(alpha, 2) +
          this.cameraPara5 * alpha) *
        this.cameraCalibrationRatio;
      this.alphaToRhoTable.push(rhoValue);
    }

    let i = 0;
    let index = 0;
    while (i < 1800) {
      while (index < this.alphaToRhoTable[i]) {
        this.rhoToAlphaTable.push(i);
        index++;
      }
      i++;
    }

    while (index < 3600) {
      this.rhoToAlphaTable.push(i);
      index++;
    }
  }

  alpha_ih_vga(alphaInRad: number): number {
    return (
      this.cameraPara0 * Math.pow(alphaInRad, 6) +
      this.cameraPara1 * Math.pow(alphaInRad, 5) +
      this.cameraPara2 * Math.pow(alphaInRad, 4) +
      this.cameraPara3 * Math.pow(alphaInRad, 3) +
      this.cameraPara4 * Math.pow(alphaInRad, 2) +
      this.cameraPara5 * alphaInRad
    );
  }

  alpha2IH(alphaInRad: number): number {
    return this.alpha_ih_vga(alphaInRad);
  }

  /**
   * Port of MoilCV.js panoramaCar.
   * Generates remap tables for a panorama-car projection.
   *
   * - alphaMaxVendor: max angular extent (degrees) from the pivot direction
   * - iCAlphaDeg / iCBetaDeg: pivot direction (degrees)
   * - flipH: mirror horizontally if true
   * - outWidth / outHeight: output image dimensions (default = camera image dims)
   *
   * For 8:3 aspect output: pass outWidth and outHeight matching 8:3 ratio.
   */
  panoramaCar(
    alphaMaxVendor: number,
    iCAlphaDeg: number,
    iCBetaDeg: number,
    flipH: boolean,
    outWidth?: number,
    outHeight?: number,
  ): RemapTables {
    const height = outHeight ?? this.cameraImageHeight;
    const width = outWidth ?? this.cameraImageWidth;

    const mapX: number[][] = new Array(height)
      .fill(0)
      .map(() => new Array(width).fill(0));
    const mapY: number[][] = new Array(height)
      .fill(0)
      .map(() => new Array(width).fill(0));

    const icx = this.cameraIcx * this.cameraRatio;
    const icy = this.cameraIcy * this.cameraRatio;
    const srcW = this.cameraImageWidth;
    const srcH = this.cameraImageHeight;

    const iCAlphaPivot = (iCAlphaDeg * Math.PI) / 180;
    const iCBetaPivot = (-iCBetaDeg * Math.PI) / 180;

    const kx = Math.sin(iCAlphaPivot) * Math.cos(iCBetaPivot);
    const ky = Math.sin(iCAlphaPivot) * Math.sin(iCBetaPivot);
    const kz = Math.cos(iCAlphaPivot);

    for (let curRow = 0; curRow < height; curRow++) {
      // Invert Y iteration: optical axis (alpha=0) di BOTTOM, outer ring di TOP.
      // Ini membuat output natural di Pannellum (lens center → nadir saat look-down).
      const ingAlpha =
        ((height - 1 - curRow) / height) * alphaMaxVendor * Math.PI / 180;
      const targetAlpha = iCAlphaPivot + ingAlpha;
      const Vx = Math.sin(targetAlpha) * Math.cos(iCBetaPivot);
      const Vy = Math.sin(targetAlpha) * Math.sin(iCBetaPivot);
      const az = Math.cos(targetAlpha);

      const kxa_x = ky * az - kz * Vy;
      const kxa_y = kz * Vx - kx * az;
      const kxa_z = kx * Vy - ky * Vx;
      const k_a = kx * Vx + ky * Vy + kz * az;

      for (let curCol = 0; curCol < width; curCol++) {
        const ingBeta = (curCol / width) * 2 * Math.PI;
        const ingSinBeta = Math.sin(ingBeta);
        const ingCosBeta = Math.cos(ingBeta);

        const V_rot_x =
          ingCosBeta * Vx +
          kxa_x * ingSinBeta +
          kx * k_a * (1 - ingCosBeta);
        const V_rot_y =
          ingCosBeta * Vy +
          kxa_y * ingSinBeta +
          ky * k_a * (1 - ingCosBeta);
        const V_rot_z =
          ingCosBeta * az +
          kxa_z * ingSinBeta +
          kz * k_a * (1 - ingCosBeta);

        const fishAlpha = Math.atan2(
          Math.sqrt(V_rot_x ** 2 + V_rot_y ** 2),
          V_rot_z,
        );
        const fishBeta = Math.PI / 2 - Math.atan2(V_rot_y, V_rot_x);

        const ihVal =
          this.alpha_ih_vga(fishAlpha) *
          this.cameraCalibrationRatio *
          this.cameraRatio;

        const origX = flipH
          ? Math.round(icx + ihVal * Math.cos(fishBeta))
          : Math.round(icx - ihVal * Math.cos(fishBeta));
        const origY = Math.round(icy - ihVal * Math.sin(fishBeta));

        if (origX >= 0 && origX < srcW && origY >= 0 && origY < srcH) {
          mapX[curRow][curCol] = origX;
          mapY[curRow][curCol] = origY;
        } else {
          mapX[curRow][curCol] = -1;
          mapY[curRow][curCol] = -1;
        }
      }
    }

    return { mapX, mapY, outWidth: width, outHeight: height };
  }

  /**
   * Original PanoramaTube — kept for compatibility (not used in 8:3 flow).
   */
  panoramaTube(alphaMax: number, alphaMin: number): RemapTables {
    const height = this.cameraImageHeight;
    const width = this.cameraImageWidth;
    const mapX: number[][] = new Array(height)
      .fill(0)
      .map(() => new Array(width).fill(0));
    const mapY: number[][] = new Array(height)
      .fill(0)
      .map(() => new Array(width).fill(0));

    const aIcx = this.cameraIcx * this.cameraRatio;
    const aIcy = this.cameraIcy * this.cameraRatio;
    const dstHeight = height;
    const D2R = (2.0 * Math.PI) / 360.0;
    const R2D = 360.0 / (2.0 * Math.PI);

    const alphaBound = [alphaMin, alphaMax];
    const hBound = [90 - alphaBound[0], 90 - alphaBound[1]];
    const zone: number[] = [];
    for (let i = 0; i < 2; i++) {
      zone[i] = Math.tan(hBound[i] * D2R);
    }
    const zoneLength = zone[0] - zone[1];
    const brickH = zoneLength / dstHeight;
    const aZone = zone[0];

    for (let positionY = 0; positionY < height; positionY++) {
      const aAlpha = 90.0 - Math.atan(aZone - brickH * positionY) * R2D;
      const alphaCalIh = this.alpha2IH(aAlpha * D2R);

      for (let positionX = 0; positionX < width; positionX++) {
        let aBeta = (positionX / width) * 2 * Math.PI;
        aBeta = Math.PI / 2 - aBeta;

        const srcX = Math.round(
          aIcx -
            alphaCalIh *
              this.cameraCalibrationRatio *
              this.cameraRatio *
              Math.cos(aBeta),
        );
        const srcY = Math.round(
          aIcy -
            alphaCalIh *
              this.cameraCalibrationRatio *
              this.cameraRatio *
              Math.sin(aBeta),
        );

        if (srcX >= 0 && srcX < width && srcY >= 0 && srcY < height) {
          mapX[positionY][positionX] = srcX;
          mapY[positionY][positionX] = srcY;
        } else {
          mapX[positionY][positionX] = -1;
          mapY[positionY][positionX] = -1;
        }
      }
    }

    return { mapX, mapY, outWidth: width, outHeight: height };
  }
}
