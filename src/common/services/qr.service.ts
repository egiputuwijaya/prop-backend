import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as QRCode from 'qrcode';

@Injectable()
export class QrService {
  constructor(private readonly configService: ConfigService) {}

  generateVerificationUrl(kioskCode: string): string {
    const frontendUrl = this.configService.getOrThrow<string>('FRONTEND_URL');

    return `${frontendUrl}/verify/${kioskCode}`;
  }

  async generateBuffer(value: string): Promise<Buffer> {
    return QRCode.toBuffer(value, {
      type: 'png',
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 400,
    });
  }

  async generateDataUrl(value: string): Promise<string> {
    return QRCode.toDataURL(value, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 400,
    });
  }

  async generateKioskVerificationQr(kioskCode: string): Promise<Buffer> {
    const url = this.generateVerificationUrl(kioskCode);

    return this.generateBuffer(url);
  }
}
