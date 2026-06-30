import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  Req,
  Query,
  Res,
  Patch,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Delete,
} from '@nestjs/common';
import type { Response } from 'express';

import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { RequestResetPasswordDto } from '../dto/request-reset-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
  ApiOkResponse,
  ApiUnauthorizedResponse,
  ApiBadRequestResponse,
} from '@nestjs/swagger';

import { Verify2FADto } from '../dto/verify-2fa.dto';
import { RoleEnum } from 'src/common/enums/merchant/role.enum';
import { Roles } from 'src/common/decorators/roles.decorator';
import { PropertyJwtAuthGuard } from '../guards/property-jwt.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { Disable2FADto } from '../dto/disable-2fa.dto';
import { MeResponseDto } from '../dto/me-response.dto';
import { RequestChangeEmailDto } from '../dto/request-change-email.dto';
import { LogoutResponseDto } from '../dto/logout-response.dto';
import { Generate2FAResponseDto } from '../dto/generate-2fa-response.dto';
import { Verify2FAResponseDto } from '../dto/veridy-2fa-response.dto';
import { Login2FAResponseDto } from '../dto/login-2fa-response.dto';
import { Login2FADto } from '../dto/login-2fa.dto';
import { Disable2FAResponseDto } from '../dto/disable-2fa-response.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { v4 as uuidv4 } from 'uuid';

@ApiTags('Property Auth')
@Controller('property/auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // =========================
  // REGISTER USER
  // =========================
  @Post('register')
  @ApiOperation({ summary: 'Register user baru' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  // =========================
  // VERIFY EMAIL
  // =========================
  @Get('verify-email')
  @ApiOperation({ summary: 'Verifikasi email user' })
  @ApiQuery({ name: 'token', required: true })
  verifyEmail(@Query('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  // =========================
  // LOGIN (COOKIE + 2FA SUPPORT)
  // =========================
  @Post('login-cookie')
  @ApiOperation({ summary: 'Login user dengan cookie & 2FA' })
  async loginWithCookie(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.loginWithCookie(dto, res);
  }

  // =========================
  // REQUEST RESET PASSWORD
  // =========================
  @Post('request-reset-password')
  @ApiOperation({ summary: 'Minta link reset password' })
  async requestResetPassword(@Body() dto: RequestResetPasswordDto) {
    return this.authService.requestResetPassword(dto.email);
  }

  // =========================
  // RESET PASSWORD
  // =========================
  @Post('reset-password')
  @ApiOperation({ summary: 'Reset password dengan token' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }

  // =========================
  // CHANGE PASSWORD (LOGIN)
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Patch('change-password')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ganti password saat user sedang login' })
  async changePassword(@Req() req: any, @Body() dto: ChangePasswordDto) {
    return this.authService.changePassword(req.user.id, dto);
  }

  // =========================
  // GET CURRENT USER (ME)
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ambil data user yang sedang login' })
  @ApiResponse({
    status: 200,
    description: 'Data user berhasil diambil',
    type: MeResponseDto,
  })
  getMe(@Req() req: any) {
    console.log('REQ USER:', req.user);
    return this.authService.getMe(req.user.id);
  }

  // =========================
  // UPLOAD FOTO PROFILE
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Post('profile-photo')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/profile', // ✅ FIX DI SINI
        filename: (req, file, cb) => {
          const uniqueName = uuidv4() + extname(file.originalname);
          cb(null, uniqueName);
        },
      }),
      limits: {
        fileSize: 1024 * 1024, // 1MB
      },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.startsWith('image')) {
          return cb(new BadRequestException('File harus berupa gambar'), false);
        }
        cb(null, true);
      },
    }),
  )
  async uploadProfilePhoto(
    @UploadedFile() file: Express.Multer.File,
    @Req() req,
  ) {
    if (!file) {
      throw new BadRequestException(
        'Upload gagal (maksimal 1MB & harus gambar)',
      );
    }

    return this.authService.uploadProfilePhoto(req.user.id, file.filename);
  }

  // =========================
  // HAPUS FOTO PROFILE
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Delete('profile-photo')
  async deleteProfilePhoto(@Req() req) {
    return this.authService.deleteProfilePhoto(req.user.id);
  }

  // =========================
  // REQUEST CHANGE EMAIL
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Post('request-change-email')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Request perubahan email user' })
  async requestChangeEmail(
    @Req() req: any,
    @Body() dto: RequestChangeEmailDto,
  ) {
    return this.authService.requestChangeEmail(req.user.id, dto.email);
  }

  // =========================
  // CONFIRM CHANGE EMAIL
  // =========================
  @Get('confirm-change-email')
  @ApiOperation({ summary: 'Konfirmasi perubahan email user' })
  @ApiQuery({ name: 'token', required: true })
  async confirmChangeEmail(@Query('token') token: string) {
    return this.authService.confirmChangeEmail(token);
  }

  // =========================
  // UPDATE PROFILE
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Patch('profile')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update profile user (nama, phone)' })
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.authService.updateProfile(req.user.id, dto);
  }

  // =========================
  // LOGOUT
  // =========================
  @Post('logout')
  @ApiOperation({
    summary: 'Logout user',
    description:
      'Menghapus access_token dan refresh_token dari cookie. Tidak membutuhkan request body.',
  })
  @ApiOkResponse({
    description: 'Logout berhasil dan cookie dihapus',
    type: LogoutResponseDto,
  })
  async logout(@Res({ passthrough: true }) res: Response) {
    return this.authService.logout(res);
  }

  // =========================
  // GENERATE 2FA
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Get('2fa/generate')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Generate QR Code 2FA',
    description: `
Endpoint ini digunakan untuk mengaktifkan Two-Factor Authentication (2FA).

Flow:
1. Frontend memanggil endpoint ini
2. Backend mengembalikan QR Code
3. User scan QR menggunakan Google Authenticator / Authy
4. Gunakan kode OTP untuk verifikasi di step berikutnya

⚠️ Endpoint ini membutuhkan login (JWT)
`,
  })
  @ApiOkResponse({
    description: 'QR Code dan recovery codes berhasil dibuat',
    type: Generate2FAResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'User tidak ditemukan / token tidak valid',
  })
  async generate2FA(@Req() req) {
    return this.authService.generate2FASecret(req.user);
  }

  // =========================
  // VERIFY 2FA
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Post('2fa/verify')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Aktifkan 2FA dengan OTP',
    description: `
Endpoint ini digunakan untuk verifikasi dan aktivasi 2FA.

Flow:
1. Panggil /2fa/generate untuk mendapatkan QR code
2. Scan QR di Google Authenticator / Authy
3. Ambil kode OTP (6 digit)
4. Kirim OTP ke endpoint ini

⚠️ Endpoint membutuhkan login (JWT)
`,
  })
  @ApiOkResponse({
    description: '2FA berhasil diaktifkan',
    type: Verify2FAResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Format OTP tidak valid (harus 6 digit)',
  })
  @ApiUnauthorizedResponse({
    description: 'OTP salah atau 2FA belum di-generate',
  })
  async verify2FA(@Req() req, @Body() dto: Verify2FADto) {
    return this.authService.verify2FA(req.user.id, dto.otp);
  }

  // =========================
  // LOGIN 2FA
  // =========================
  @Post('login-2fa')
  @ApiOperation({
    summary: 'Login dengan OTP 2FA',
    description: `
Endpoint ini adalah tahap kedua login (2FA).

Flow:
1. User login dengan email/password
2. Backend mengembalikan tempToken
3. User memasukkan OTP dari authenticator
4. Kirim tempToken + OTP ke endpoint ini

OTP bisa berupa:
- Kode 6 digit dari Google Authenticator / Authy
- Recovery code (jika tidak punya akses ke device)

⚠️ Endpoint ini TIDAK menggunakan Bearer token
⚠️ Akan meng-set cookie access_token & refresh_token
`,
  })
  @ApiOkResponse({
    description: 'Login berhasil (cookie diset)',
    type: Login2FAResponseDto,
    schema: {
      example: {
        message: 'Login berhasil',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Format request tidak valid',
  })
  @ApiUnauthorizedResponse({
    description: 'Token 2FA tidak valid / OTP salah / 2FA tidak aktif',
  })
  async login2FA(
    @Body() body: Login2FADto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.loginWith2FA(body.tempToken, body.otp, res);
  }

  // =========================
  // DISABLE 2FA
  // =========================
  @UseGuards(PropertyJwtAuthGuard)
  @Post('2fa/disable')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Nonaktifkan 2FA',
    description: `
Endpoint ini digunakan untuk menonaktifkan Two-Factor Authentication (2FA).

Syarat:
- User harus login (JWT)
- Harus memasukkan password
- Harus memasukkan OTP dari authenticator

⚠️ Recovery code tidak bisa digunakan di endpoint ini
`,
  })
  @ApiOkResponse({
    description: '2FA berhasil dinonaktifkan',
    type: Disable2FAResponseDto,
    schema: {
      example: {
        message: '2FA berhasil dinonaktifkan',
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Format request tidak valid',
  })
  @ApiUnauthorizedResponse({
    description:
      'User tidak ditemukan / password salah / OTP salah / 2FA tidak aktif',
  })
  async disable2FA(@Req() req: any, @Body() dto: Disable2FADto) {
    return this.authService.disable2FA(req.user.id, dto.password, dto.otp);
  }
}
