// File: src/modules/auth/services/auth.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not, IsNull } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';
import { Response } from 'express';

import { MailService } from '../../../../common/services/mail.service';
import { PropertyUser } from '../entities/property-user.entity';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';

import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';

import {
  consumeRecoveryCode,
  verifyRecoveryCode,
} from '../utils/two-factor.utils';

import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(PropertyUser, 'property')
    private userRepo: Repository<PropertyUser>,
    private jwtService: JwtService,
    private mailService: MailService,
  ) {}

  // ======================
  // REGISTER USER
  // ======================
  private async generateUserCode(): Promise<string> {
    const lastUser = await this.userRepo.findOne({
      where: {
        userCode: Not(IsNull()),
      },
      order: {
        created_at: 'DESC',
      },
    });

    let nextNumber = 1;

    if (lastUser?.userCode) {
      nextNumber = parseInt(lastUser.userCode.replace('USR-', ''), 10) + 1;
    }

    return `USR-${String(nextNumber).padStart(6, '0')}`;
  }

  async register(data: RegisterDto) {
    const exist = await this.userRepo.findOne({
      where: { email: data.email },
      withDeleted: true,
    });

    if (exist) {
      if (exist.deletedAt) {
        const deletedDate = new Date(exist.deletedAt);
        const now = new Date();

        const diffDays =
          (now.getTime() - deletedDate.getTime()) / (1000 * 60 * 60 * 24);

        const remainingDays = Math.ceil(30 - diffDays);

        if (remainingDays > 0) {
          throw new UnauthorizedException(
            `Akun ini telah dihapus. Silakan tunggu ${remainingDays} hari sebelum mendaftar kembali atau hubungi admin.`,
          );
        }
        await this.userRepo.delete(exist.id);
      } else {
        throw new BadRequestException('Email sudah terdaftar');
      }
    }

    const hashed = await bcrypt.hash(data.password, 10);
    const token = crypto.randomBytes(32).toString('hex');
    const userCode = await this.generateUserCode();

    const user = this.userRepo.create({
      ...data,
      userCode,
      password: hashed,
      emailVerificationToken: token,
      emailVerificationExpire: new Date(Date.now() + 1000 * 60 * 60),
      isVerified: false,
      roles: [PropertyRoleEnum.PUBLIC],
    });

    await this.userRepo.save(user);
    await this.mailService.sendPropertyVerificationEmail(user.email, token);

    return { message: 'Register berhasil, silakan cek email untuk verifikasi' };
  }

  // ======================
  // VERIFY EMAIL
  // ======================
  async verifyEmail(token: string) {
    const user = await this.userRepo.findOne({
      where: { emailVerificationToken: token },
    });
    if (!user || !user.emailVerificationExpire) {
      throw new UnauthorizedException('Token tidak valid');
    }
    if (user.emailVerificationExpire < new Date()) {
      throw new UnauthorizedException('Token expired');
    }

    user.isVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpire = null;
    await this.userRepo.save(user);

    return { message: 'Email berhasil diverifikasi' };
  }

  // ======================
  // LOGIN
  // ======================
  async login(dto: LoginDto) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .withDeleted()
      .where('user.email = :email', { email: dto.email })
      .getOne();

    if (!user) throw new UnauthorizedException('Email atau Password salah');

    if (user.deletedAt) {
      const deletedDate = new Date(user.deletedAt);
      const now = new Date();

      const diffDays =
        (now.getTime() - deletedDate.getTime()) / (1000 * 60 * 60 * 24);

      const remainingDays = Math.ceil(30 - diffDays);

      if (remainingDays > 0) {
        throw new UnauthorizedException(
          `Akun Anda telah dihapus. Silakan hubungi admin atau tunggu ${remainingDays} hari untuk mendaftar kembali.`,
        );
      }

      throw new UnauthorizedException(
        'Akun sudah dihapus permanen. Silakan daftar ulang.',
      );
    }

    if (!user.isVerified)
      throw new UnauthorizedException('Email belum diverifikasi');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Email atau Password salah');

    if (user.isBlocked) {
      throw new UnauthorizedException(
        'Akun anda telah diblokir. Silakan hubungi admin.',
      );
    }

    return this.generateToken(user);
  }

  // ======================
  // GENERATE JWT TOKEN
  // ======================
  generateToken(user: PropertyUser) {
    const payload = { sub: user.id, email: user.email, roles: user.roles };

    return {
      access_token: this.jwtService.sign(payload, {
        secret: process.env.JWT_SECRET,
        expiresIn: '1d',
      }),
      refresh_token: this.jwtService.sign(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: '7d',
      }),
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
      },
    };
  }

  // ======================
  // SET COOKIE TOKEN
  // ======================
  private setCookieTokens(user: PropertyUser, res: Response) {
    const payload = { sub: user.id, email: user.email, roles: user.roles };

    const access_token = this.jwtService.sign(payload, {
      secret: process.env.JWT_SECRET,
      expiresIn: '1d',
    });
    const refresh_token = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET,
      expiresIn: '7d',
    });

    console.log('==== TOKENS TO SEND TO FRONTEND ====');
    console.log('Access Token:', access_token);
    console.log('Refresh Token:', refresh_token);
    console.log('===================================');

    const isProd = process.env.NODE_ENV === 'production';

    res.cookie('access_token', access_token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 60 * 60 * 1000,
    });

    res.cookie('refresh_token', refresh_token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
      maxAge: 60 * 60 * 1000,
    });

    return {
      message: 'Login berhasil',
      user: {
        id: user.id,
        email: user.email,
        roles: user.roles,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
      },
    };
  }

  // ======================
  // LOGIN DENGAN COOKIE
  // ======================
  async loginWithCookie(dto: LoginDto, res: Response) {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .withDeleted()
      .where('user.email = :email', { email: dto.email })
      .getOne();

    if (!user) throw new UnauthorizedException('Email atau password salah');

    if (user.deletedAt) {
      const deletedDate = new Date(user.deletedAt);
      const now = new Date();

      const diffDays =
        (now.getTime() - deletedDate.getTime()) / (1000 * 60 * 60 * 24);

      const remainingDays = Math.ceil(30 - diffDays);

      if (remainingDays > 0) {
        throw new UnauthorizedException(
          `Akun Anda telah dihapus. Silakan hubungi admin atau tunggu ${remainingDays} hari untuk mendaftar kembali.`,
        );
      }

      throw new UnauthorizedException(
        'Akun sudah dihapus permanen. Silakan daftar ulang.',
      );
    }

    if (!user.isVerified)
      throw new UnauthorizedException('Email belum diverifikasi');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Email atau password salah');

    if (user.isBlocked) {
      throw new UnauthorizedException(
        'Akun anda telah diblokir. Silakan hubungi admin',
      );
    }

    if (user.isTwoFactorEnabled) {
      const tempToken = this.jwtService.sign(
        { sub: user.id },
        { secret: process.env.JWT_TEMP_2FA, expiresIn: '20m' },
      );
      return { message: '2FA required', tempToken };
    }

    return this.setCookieTokens(user, res);
  }

  // ======================
  // REQUEST RESET PASSWORD
  // ======================
  async requestResetPassword(email: string) {
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user)
      return { message: 'Email reset password dikirim jika email terdaftar' };

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    user.resetToken = hashedToken;
    user.resetTokenExpire = new Date(Date.now() + 1000 * 60 * 60); // 1 jam

    await this.userRepo.save(user);

    // Kirim RAW token ke email
    await this.mailService.sendPropertyResetPassword(user.email, rawToken);

    return { message: 'Email reset password dikirim jika email terdaftar' };
  }

  // ======================
  // RESET PASSWORD
  // ======================
  async resetPassword(dto: ResetPasswordDto) {
    const { token, password } = dto;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await this.userRepo.findOne({
      where: { resetToken: hashedToken },
    });

    if (!user || !user.resetTokenExpire) {
      throw new BadRequestException('Token tidak valid');
    }

    if (user.resetTokenExpire < new Date()) {
      throw new BadRequestException('Token sudah expired');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    user.resetToken = null;
    user.resetTokenExpire = null;

    await this.userRepo.save(user);

    return { message: 'Password berhasil diubah' };
  }

  // ======================
  // CHANGE PASSWORD
  // ======================
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const { currentPassword, newPassword } = dto;

    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }
    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      throw new UnauthorizedException('Password lama salah');
    }
    const isSamePassword = await bcrypt.compare(newPassword, user.password);

    if (isSamePassword) {
      throw new BadRequestException(
        'Password baru tidak boleh sama dengan password lama',
      );
    }
    const hashed = await bcrypt.hash(newPassword, 10);
    user.password = hashed;

    await this.userRepo.save(user);

    return { message: 'Password berhasil diubah' };
  }

  // ======================
  // QR CODE & 2FA
  // ======================
  async generate2FASecret(userPayload: any) {
    const user = await this.userRepo.findOne({
      where: { id: userPayload.id },
    });

    if (!user) throw new UnauthorizedException('User tidak ditemukan');

    const secret = speakeasy.generateSecret({ name: `MyApp (${user.email})` });
    const qrCodeDataUrl = await QRCode.toDataURL(secret.otpauth_url);

    user.twoFactorTempSecret = secret.base32;
    user.twoFactorRecoveryCodes = Array.from({ length: 5 }, () =>
      crypto.randomBytes(4).toString('hex'),
    );

    await this.userRepo.save(user);

    return {
      qrCode: qrCodeDataUrl,
      recoveryCodes: user.twoFactorRecoveryCodes,
    };
  }

  // ======================
  // VERIFIKASI 2 FA
  // ======================
  async verify2FA(userId: string, otp: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user || !user.twoFactorTempSecret)
      throw new UnauthorizedException('2FA belum diaktifkan');

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorTempSecret,
      encoding: 'base32',
      token: otp,
      window: 1,
    });

    if (!verified) throw new UnauthorizedException('OTP salah');

    user.twoFactorSecret = user.twoFactorTempSecret;
    user.twoFactorTempSecret = null;
    user.isTwoFactorEnabled = true;

    await this.userRepo.save(user);

    return {
      message: '2FA berhasil diaktifkan',
      recoveryCodes: user.twoFactorRecoveryCodes,
    };
  }

  // ======================
  // VALIDASI 2 FA
  // ======================
  async validate2FAToken(user: PropertyUser, token: string) {
    if (!user.twoFactorSecret) return false;
    const validOTP = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 1,
    });

    const recoveryIndex = user.twoFactorRecoveryCodes?.indexOf(token);
    if (
      user.twoFactorRecoveryCodes &&
      recoveryIndex !== undefined &&
      recoveryIndex >= 0
    ) {
      user.twoFactorRecoveryCodes.splice(recoveryIndex, 1);
      await this.userRepo.save(user);
      return true;
    }

    return validOTP;
  }

  // ======================
  // LOGIN DENGAN 2 FA
  // ======================
  async loginWith2FA(tempToken: string, otp: string, res: Response) {
    let payload: any;
    try {
      payload = this.jwtService.verify(tempToken, {
        secret: process.env.JWT_TEMP_2FA,
      });
    } catch {
      throw new UnauthorizedException('Token 2FA tidak valid');
    }
    const user = await this.userRepo.findOne({
      where: { id: payload.sub },
    });

    if (!user || !user.isTwoFactorEnabled) {
      throw new UnauthorizedException('2FA tidak aktif');
    }

    const recoveryCodes = user.twoFactorRecoveryCodes ?? [];
    const isOTP = /^\d{6}$/.test(otp);

    let isValid = false;
    if (isOTP) {
      isValid = await this.validate2FAToken(user, otp);
    } else {
      isValid = await verifyRecoveryCode(
        user.twoFactorRecoveryCodes ?? [],
        otp,
      );
    }

    if (!isValid) {
      throw new UnauthorizedException('OTP tidak valid');
    }
    if (!isOTP) {
      user.twoFactorRecoveryCodes = await consumeRecoveryCode(
        recoveryCodes,
        otp,
      );

      await this.userRepo.save(user);
    }
    return this.setCookieTokens(user, res);
  }

  // =========================
  // LOGOUT
  // =========================
  async logout(res: Response) {
    const isProd = process.env.NODE_ENV === 'production';

    res.clearCookie('access_token', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    });

    res.clearCookie('refresh_token', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax',
    });

    return { message: 'Logout berhasil' };
  }

  // ======================
  // MENGAMBIL PROFILE
  // ======================
  async getMe(userId: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');

    return {
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        isVerified: user.isVerified,
        email: user.email,
        roles: user.roles,
        isTwoFactorEnabled: user.isTwoFactorEnabled,
        profilePhoto: user.profilePhoto ?? null,
        ownerSuspended: !!user.ownerSuspendedAt,
      },
    };
  }

  // ======================
  // UPDATE PROFILE
  // ======================
  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');

    let emailChangeRequested = false;

    if (dto.name !== undefined) {
      user.name = dto.name;
    }

    if (dto.phone !== undefined) {
      user.phone = dto.phone;
    }

    if (dto.email && dto.email !== user.email) {
      const existingUser = await this.userRepo.findOne({
        where: [{ email: dto.email }, { pendingEmail: dto.email }],
      });

      if (existingUser) {
        throw new BadRequestException('Email sudah digunakan');
      }

      const token = crypto.randomBytes(32).toString('hex');

      user.pendingEmail = dto.email;
      user.emailChangeToken = token;
      user.emailChangeTokenExpire = new Date(Date.now() + 1000 * 60 * 30);
      emailChangeRequested = true;
    }

    await this.userRepo.save(user);

    if (emailChangeRequested && user.pendingEmail && user.emailChangeToken) {
      await this.mailService.sendChangeEmailVerification(
        user.pendingEmail,
        user.emailChangeToken,
      );
    }

    return {
      message: emailChangeRequested
        ? 'Profil berhasil diperbarui. Link verifikasi telah dikirim ke email baru.'
        : 'Profil berhasil diperbarui',
    };
  }

  // ======================
  // UPLOAD FOTO PROFILE
  // ======================
  async uploadProfilePhoto(userId: string, filename: string) {
    if (!filename) {
      throw new BadRequestException('File tidak valid');
    }

    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    // hapus file lama (jika ada)
    if (user.profilePhoto) {
      const fs = await import('fs');
      const path = await import('path');

      const oldPath = path.join(
        process.cwd(),
        'documents_public/profile',
        user.profilePhoto,
      );

      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
    }

    user.profilePhoto = filename;

    await this.userRepo.save(user);

    return {
      message: 'Foto profile berhasil diperbarui',
      file: filename,
    };
  }

  // ======================
  // HAPUS FOTO PROFILE
  // ======================
  async deleteProfilePhoto(userId: string) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User tidak ditemukan');
    }

    if (!user.profilePhoto) {
      throw new BadRequestException('User tidak memiliki foto');
    }

    const fs = await import('fs');
    const path = await import('path');

    const filePath = path.join(
      process.cwd(),
      'documents_public/profile',
      user.profilePhoto,
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    user.profilePhoto = null;

    await this.userRepo.save(user);

    return {
      message: 'Foto profile berhasil dihapus',
    };
  }

  // ======================
  // REQUEST CHANGE EMAIL
  // ======================
  async requestChangeEmail(userId: string, newEmail: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');

    if (newEmail === user.email) {
      throw new BadRequestException(
        'Email baru tidak boleh sama dengan email lama',
      );
    }

    const existingUser = await this.userRepo.findOne({
      where: [{ email: newEmail }, { pendingEmail: newEmail }],
    });

    if (existingUser) {
      throw new BadRequestException('Email sudah digunakan');
    }

    const token = crypto.randomBytes(32).toString('hex');

    user.pendingEmail = newEmail;
    user.emailChangeToken = token;
    user.emailChangeTokenExpire = new Date(Date.now() + 1000 * 60 * 30);

    await this.userRepo.save(user);

    await this.mailService.sendChangeEmailVerification(newEmail, token);

    return {
      message: 'Link verifikasi email baru telah dikirim',
    };
  }

  // ======================
  // CONFIRM CHANGE EMAIL
  // ======================
  async confirmChangeEmail(token: string) {
    const user = await this.userRepo.findOne({
      where: { emailChangeToken: token },
    });

    if (!user || !user.emailChangeTokenExpire) {
      throw new UnauthorizedException('Token tidak valid');
    }

    if (user.emailChangeTokenExpire < new Date()) {
      throw new UnauthorizedException('Token expired');
    }

    if (!user.pendingEmail) {
      throw new BadRequestException(
        'Tidak ada email baru yang menunggu verifikasi',
      );
    }

    const existingUser = await this.userRepo.findOne({
      where: { email: user.pendingEmail },
    });

    if (existingUser) {
      throw new BadRequestException('Email baru sudah digunakan user lain');
    }

    user.email = user.pendingEmail;
    user.pendingEmail = null;
    user.emailChangeToken = null;
    user.emailChangeTokenExpire = null;
    user.isVerified = true;

    await this.userRepo.save(user);

    return {
      message: 'Email berhasil diperbarui',
    };
  }

  // ======================
  // DISABLE 2 FA
  // ======================
  async disable2FA(userId: string, password: string, otp: string) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User tidak ditemukan');
    if (!user.isTwoFactorEnabled)
      throw new UnauthorizedException('2FA tidak aktif');

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) throw new UnauthorizedException('Password salah');

    const validOTP = await this.validate2FAToken(user, otp);
    if (!validOTP) throw new UnauthorizedException('OTP tidak valid');

    user.isTwoFactorEnabled = false;
    user.twoFactorSecret = null;
    user.twoFactorTempSecret = null;
    user.twoFactorRecoveryCodes = [];

    await this.userRepo.save(user);
    return { message: '2FA berhasil dinonaktifkan' };
  }
}
