import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';

export class OtpService {
  generateSecret() {
    return speakeasy.generateSecret();
  }

  async generateQrCode(secret: string) {
    return QRCode.toDataURL(secret);
  }

  verifyToken(secret: string, token: string) {
    return speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
    });
  }
}
