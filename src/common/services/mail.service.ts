import * as nodemailer from 'nodemailer';
import { Injectable } from '@nestjs/common';
import { PdfService } from './pdf.service';

@Injectable()
export class MailService {
  constructor(private pdfService: PdfService) {}

  transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: 587,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  // =========================
  // RESET PASSWORD MERCHANT HUB
  // =========================
  async sendResetPassword(email: string, token: string) {
    const link = `http://localhost:3000/reset-password?token=${token}`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Reset Password',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Reset Password Akun</h3>

      <p style="line-height:1.6;">
        Kami menerima permintaan untuk melakukan pengaturan ulang kata sandi akun Anda.
      </p>

      <p style="line-height:1.6;">
        Klik tombol di bawah ini untuk membuat password baru:
      </p>

      <!-- BUTTON -->
      <div style="text-align:center;margin:25px 0;">
        <a href="${link}"
           style="background:#0d9488;color:#ffffff;padding:12px 24px;
                  text-decoration:none;border-radius:6px;
                  font-weight:bold;display:inline-block;">
          Reset Password
        </a>
      </div>

      <p style="line-height:1.6;">
        Tautan ini bersifat sementara demi menjaga keamanan akun Anda.
        Segera lakukan perubahan password sebelum masa berlaku berakhir.
      </p>

      <p style="line-height:1.6;">
        Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan email ini.
      </p>

      <p style="line-height:1.6;">
        Demi keamanan, jangan membagikan tautan reset password kepada siapa pun.
      </p>

      <p style="line-height:1.6;">
        Terima kasih 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // RESET PASSWORD PROPERTY HUB
  // =========================
  async sendPropertyResetPassword(email: string, token: string) {
    const link = `http://localhost:3000/property-hub/reset-password?token=${token}`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Reset Password Property Hub',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <!-- HEADER -->
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">
        Platform Manajemen Properti & Penyewaan
      </p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Reset Password Akun</h3>

      <p style="line-height:1.6;">
        Kami menerima permintaan untuk mengatur ulang kata sandi akun
        <b>Property Hub</b> Anda.
      </p>

      <p style="line-height:1.6;">
        Untuk melanjutkan proses reset password, silakan klik tombol di bawah
        ini untuk membuat kata sandi baru dan mendapatkan kembali akses ke akun Anda.
      </p>

      <!-- BUTTON -->
      <div style="text-align:center;margin:25px 0;">
        <a href="${link}"
           style="background:#4274D9;color:#ffffff;padding:12px 24px;
                  text-decoration:none;border-radius:6px;
                  font-weight:bold;display:inline-block;">
          Reset Password
        </a>
      </div>

      <p style="line-height:1.6;">
        Demi keamanan akun, tautan ini hanya berlaku untuk sementara waktu.
        Jika masa berlaku telah habis, Anda dapat mengajukan permintaan reset
        password kembali melalui halaman login.
      </p>

      <p style="line-height:1.6;">
        Jika Anda tidak merasa melakukan permintaan ini, silakan abaikan email ini.
        Tidak ada perubahan yang akan dilakukan pada akun Anda tanpa tindakan
        lebih lanjut melalui tautan di atas.
      </p>

      <p style="line-height:1.6;">
        Demi menjaga keamanan akun, jangan membagikan tautan reset password ini
        kepada siapa pun.
      </p>

      <p style="line-height:1.6;">
        Terima kasih telah menggunakan Property Hub.
      </p>

      <p style="line-height:1.6;margin-top:24px;">
        Salam,<br>
        <strong>Tim Property Hub</strong>
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">
        © ${new Date().getFullYear()} Property Hub
      </p>
      <p style="margin:5px 0 0;">
        Platform Manajemen Properti & Penyewaan
      </p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // VERIFIKASI EMAIL MERCHANT HUB
  // =========================
  async sendVerificationEmail(email: string, token: string) {
    const link = `http://localhost:3000/merchant-hub/verify-email?token=${token}`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Verifikasi Email',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Verifikasi Akun Anda</h3>

      <p style="line-height:1.6;">
        Terima kasih telah melakukan pendaftaran pada sistem <b>Merchant Hub</b>.
        Untuk mengaktifkan akun Anda, silakan lakukan proses verifikasi email terlebih dahulu.
      </p>

      <p style="line-height:1.6;">
        Klik tombol di bawah ini untuk melakukan verifikasi akun:
      </p>

      <!-- BUTTON -->
      <div style="text-align:center;margin:25px 0;">
        <a href="${link}"
           style="background:#0d9488;color:#ffffff;padding:12px 24px;
                  text-decoration:none;border-radius:6px;
                  font-weight:bold;display:inline-block;">
          Verifikasi Akun
        </a>
      </div>

      <p style="line-height:1.6;">
        Jika Anda tidak merasa melakukan pendaftaran, silakan abaikan email ini.
      </p>

      <p style="line-height:1.6;">
        Demi keamanan akun, jangan membagikan tautan verifikasi ini kepada siapa pun.
      </p>

      <p style="line-height:1.6;">
        Terima kasih telah bergabung bersama kami 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // KONFIRMASI PERUBAHAN EMAIL
  // =========================
  async sendChangeEmailVerification(email: string, token: string) {
    const link = `http://localhost:3000/confirm-change-email?token=${token}`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Konfirmasi Perubahan Email',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Konfirmasi Perubahan Email</h3>

      <p style="line-height:1.6;">
        Kami menerima permintaan perubahan alamat email pada akun Anda.
      </p>

      <p style="line-height:1.6;">
        Untuk mengaktifkan alamat email baru, silakan lakukan konfirmasi
        dengan menekan tombol di bawah ini:
      </p>

      <!-- BUTTON -->
      <div style="text-align:center;margin:25px 0;">
        <a href="${link}"
           style="background:#0d9488;color:#ffffff;padding:12px 24px;
                  text-decoration:none;border-radius:6px;
                  font-weight:bold;display:inline-block;">
          Konfirmasi Email Baru
        </a>
      </div>

      <p style="line-height:1.6;">
        Demi keamanan akun, tautan ini hanya berlaku sementara dan
        tidak boleh dibagikan kepada pihak lain.
      </p>

      <p style="line-height:1.6;">
        Jika Anda tidak merasa melakukan perubahan email, segera abaikan email ini
        atau hubungi administrator sistem.
      </p>

      <p style="line-height:1.6;">
        Terima kasih telah menggunakan layanan kami 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // PENGAJUAN JADI MERCHANT APPROVED
  // =========================
  async sendMerchantVerificationApproved(
    email: string,
    name: string,
    pdfBuffer: Buffer,
    documentNumber: string,
  ) {
    await this.transporter.sendMail({
      to: email,

      subject: 'Pengajuan Merchant Disetujui 🎉',

      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial,sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:10px;overflow:hidden;">

    <div style="background:#0d9488;color:#fff;padding:20px;text-align:center;">
      <h2 style="margin:0;">
        Merchant Hub
      </h2>

      <p style="margin-top:8px;font-size:12px;">
        Sistem Verifikasi Merchant
      </p>
    </div>

    <div style="padding:30px;color:#333;">
      <h3>
        Halo ${name},
      </h3>

      <p style="line-height:1.7;">
        Selamat 🎉 Pengajuan merchant Anda telah berhasil disetujui.
      </p>

      <div style="background:#f0fdfa;padding:15px;border-left:4px solid #0d9488;border-radius:6px;">
        <strong>Nomor Surat:</strong><br/>
        ${documentNumber}
      </div>

      <p style="margin-top:20px;line-height:1.7;">
        Saat ini akun Anda telah memiliki akses merchant dan dapat mulai mengajukan kios.
      </p>

      <p style="line-height:1.7;">
        Surat persetujuan resmi terlampir pada email ini.
      </p>
    </div>

    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      © ${new Date().getFullYear()} Merchant Hub
    </div>

  </div>
</div>
`,
      attachments: [
        {
          filename: `merchant-${documentNumber}.pdf`,
          content: pdfBuffer,
        },
      ],
    });
  }

  // =========================
  // PENGAJUAN JADI MERCHANT REJECT
  // =========================
  async sendMerchantVerificationRejected(
    email: string,
    name: string,
    reason: string,
  ) {
    await this.transporter.sendMail({
      to: email,

      subject: 'Pengajuan Merchant Ditolak',

      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">
        Merchant Hub
      </h2>

      <p style="margin:5px 0 0;font-size:12px;">
        Sistem Verifikasi Merchant
      </p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">
        Halo ${name},
      </h3>

      <p style="line-height:1.6;">
        Terima kasih telah mengajukan verifikasi merchant pada platform kami.
      </p>

      <p style="line-height:1.6;">
        Setelah melalui proses pemeriksaan dan evaluasi dokumen,
        dengan ini kami informasikan bahwa pengajuan merchant Anda
        <b style="color:#dc2626;">ditolak</b>.
      </p>

      <!-- BOX ALASAN -->
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Alasan Penolakan:</b><br/>
          <span style="color:#b91c1c;">
            ${reason}
          </span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Anda dapat memperbaiki data dan mengajukan kembali
        verifikasi merchant setelah memastikan seluruh dokumen
        dan informasi telah sesuai.
      </p>

      <p style="line-height:1.6;">
        Pastikan:
      </p>

      <ul style="padding-left:20px;line-height:1.8;color:#444;">
        <li>Data identitas sesuai KTP</li>
        <li>NIK dan NIB valid</li>
        <li>Dokumen terlihat jelas</li>
        <li>Alamat sesuai data resmi</li>
      </ul>

      <p style="line-height:1.6;margin-top:20px;">
        Terima kasih atas perhatian dan kerja samanya 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">
        © ${new Date().getFullYear()} Merchant Hub
      </p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // ROLE MERCHANT SUSPAND
  // =========================
  async sendMerchantSuspended(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,

      subject: 'Akses Merchant Anda Disuspend',

      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <div style="background:#0f766e;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Merchant Hub</h2>

      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">
        Pemberitahuan Suspend Merchant
      </p>
    </div>

    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">
        Halo ${name},
      </h3>

      <p style="line-height:1.7;">
        Kami ingin memberitahukan bahwa akses merchant pada akun Anda
        saat ini telah <b style="color:#dc2626;">disuspend sementara</b>
        oleh administrator Merchant Hub.
      </p>

      <div
        style="
          background:#fef2f2;
          border-left:4px solid #dc2626;
          padding:15px;
          margin:20px 0;
          border-radius:6px;
        "
      >
        <strong>Alasan Suspend:</strong>
        <br />
        ${reason}
      </div>

      <p style="line-height:1.7;">
        Selama masa suspend:
      </p>

      <ul style="line-height:1.8;">
        <li>Tidak dapat mengakses dashboard merchant</li>
        <li>Tidak dapat mengelola kios</li>
        <li>Tidak dapat melakukan aktivitas merchant</li>
      </ul>

      <p style="line-height:1.7;">
        Data kios dan akun Anda tetap aman dan tidak dihapus dari sistem.
      </p>

      <p style="line-height:1.7;">
        Jika Anda memerlukan informasi lebih lanjut,
        silakan hubungi administrator Merchant Hub.
      </p>

      <p style="margin-top:25px;">
        Terima kasih atas perhatian dan kerja sama Anda.
      </p>

      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/>
        <b>Tim Merchant Hub</b>
      </p>
    </div>

    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#6b7280;">
      © ${new Date().getFullYear()} Merchant Hub
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // ROLE MERCHANT UNSUSPENDED
  // =========================
  async sendMerchantUnsuspended(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,

      subject: 'Akses Merchant Anda Telah Dipulihkan',

      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <div style="background:#0f766e;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Merchant Hub</h2>

      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">
        Pemberitahuan Aktivasi Merchant
      </p>
    </div>

    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">
        Halo ${name},
      </h3>

      <p style="line-height:1.7;">
        Kami dengan senang hati memberitahukan bahwa
        akses merchant pada akun Anda telah
        <b style="color:#0f766e;">diaktifkan kembali</b>.
      </p>

      <p style="line-height:1.7;">
        Anda kini dapat kembali:
      </p>

      <ul style="line-height:1.8;">
        <li>Mengakses dashboard merchant</li>
        <li>Mengelola kios yang dimiliki</li>
        <li>Menggunakan seluruh fitur merchant</li>
      </ul>

      <p style="line-height:1.7;">
        Terima kasih atas kerja sama dan kepatuhan Anda terhadap kebijakan platform.
      </p>

      <p style="margin-top:25px;">
        Selamat kembali beraktivitas di Merchant Hub 🙏
      </p>

      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/>
        <b>Tim Merchant Hub</b>
      </p>
    </div>

    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#6b7280;">
      © ${new Date().getFullYear()} Merchant Hub
    </div>

  </div>
</div>
`,
    });
  }

  //============================================================================

  // =========================
  // PENGAJUAN KIOS APPROVED
  // =========================
  async sendMerchantApprovedWithAttachment(
    email: string,
    name: string,
    pdfBuffer: Buffer,
    qrBuffer: Buffer,
    documentNumber: string,
    kioskCode: string,
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Kios Untukmu Disetujui 🎉',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Selamat! Pengajuan kios Anda telah 
        <b style="color:#0d9488;">berhasil dan disetujui</b>.
      </p>

      <!-- BOX INFO -->
      <div style="background:#f0fdfa;border-left:4px solid #0d9488;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Nomor Surat:</b><br/>
          <span style="font-size:16px;color:#0d9488;">${documentNumber}</span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Silakan lihat lampiran untuk surat resmi persetujuan pengajuan kios Anda.
      </p>

      <p style="line-height:1.6;">
  Kami juga melampirkan QR Verifikasi Merchant Hub.
  Silakan cetak dan tempelkan QR tersebut pada kios yang telah disetujui
  agar masyarakat dapat melakukan verifikasi keaslian kios secara langsung.
</p>

      <p style="line-height:1.6;">
        Terima kasih telah bergabung bersama kami 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
      attachments: [
        {
          filename: `surat-${documentNumber}.pdf`,
          content: pdfBuffer,
        },
        {
          filename: `QR-${kioskCode}.png`,
          content: qrBuffer,
        },
      ],
    });
  }

  // =========================
  // PENGAJUAN KIOS REJECT
  // =========================
  async sendMerchantRejected(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Merchant Ditolak',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Terima kasih atas pengajuan kios yang telah Anda ajukan pada sistem kami.
      </p>

      <p style="line-height:1.6;">
        Setelah melalui proses verifikasi dan evaluasi, dengan ini kami informasikan bahwa
        pengajuan kios Anda <b style="color:#dc2626;">ditolak</b>.
      </p>

      <!-- BOX ALASAN -->
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Alasan Penolakan:</b><br/>
          <span style="color:#b91c1c;">${reason}</span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Anda dapat melakukan perbaikan data dan mengajukan kembali permohonan
        <b>setelah 24 jam</b> sejak email ini diterima.
      </p>

      <p style="line-height:1.6;">
        Pastikan seluruh data dan dokumen yang diunggah telah sesuai dengan ketentuan yang berlaku.
      </p>

      <p style="line-height:1.6;">
        Terima kasih atas perhatian dan kerja samanya.
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // BLOKIR USER
  // =========================
  async sendUserBlocked(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Diblokir',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#0f766e;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">
        Pemberitahuan Pembatasan Akses Akun
      </p>
    </div>

    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Kami ingin memberitahukan bahwa akun Merchant Hub Anda saat ini telah 
        <b style="color:#0f766e;">dibatasi aksesnya</b> oleh administrator 
        berdasarkan hasil evaluasi terhadap aktivitas akun.
      </p>

      <div style="
        background:#ecfdf5;
        border-left:4px solid #14b8a6;
        padding:15px;
        margin:20px 0;
        border-radius:6px;
      ">
        <b>Alasan Pembatasan:</b><br/>
        <span style="color:#065f46;">${reason}</span>
      </div>

      <p style="line-height:1.6;">
        Selama periode pembatasan ini, Anda tidak dapat mengakses layanan Merchant Hub.
        Apabila Anda memerlukan klarifikasi atau merasa terjadi kekeliruan,
        silakan menghubungi tim administrator melalui layanan dukungan resmi.
      </p>

      <p style="margin-top:25px;">
        Terima kasih atas perhatian dan kerja sama Anda.
      </p>

      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/>
        <b>Tim Merchant Hub</b>
      </p>
    </div>

    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#6b7280;">
      © ${new Date().getFullYear()} Merchant Hub
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // UNBLOKIR USER
  // =========================
  async sendUserUnblocked(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Telah Diaktifkan Kembali',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;">
    
    <div style="background:#0f766e;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">
        Pemberitahuan Aktivasi Kembali Akun
      </p>
    </div>

    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Kami dengan senang hati memberitahukan bahwa akun Merchant Hub Anda telah 
        <b style="color:#0f766e;">diaktifkan kembali</b> dan kini dapat digunakan seperti biasa.
      </p>

      <p style="line-height:1.6;">
        Anda sudah dapat kembali mengakses sistem menggunakan akun Anda untuk
        melanjutkan aktivitas layanan Merchant Hub.
      </p>

      <p style="margin-top:25px;">
        Terima kasih atas kepercayaan Anda kepada Merchant Hub.
      </p>

      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/>
        <b>Tim Merchant Hub</b>
      </p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // HAPUS USER PERMANEN
  // =========================
  async sendUserDeleted(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Telah Dihapus',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;">
    
    <div style="background:#0f766e;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">
        Pemberitahuan Penghapusan Akun
      </p>
    </div>

    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Kami ingin memberitahukan bahwa akun Merchant Hub Anda telah 
        <b>dihapus secara permanen</b> dari sistem kami sesuai dengan 
        kebijakan layanan yang berlaku.
      </p>

      <div style="
        background:#ecfdf5;
        padding:15px;
        margin:20px 0;
        border-left:4px solid #14b8a6;
        border-radius:6px;
      ">
        <b>Alasan Penghapusan Akun:</b><br/>
        <span style="color:#065f46;">${reason}</span>
      </div>

      <p style="line-height:1.6;">
        Apabila Anda memerlukan klarifikasi lebih lanjut atau memiliki pertanyaan,
        silakan menghubungi tim administrator kami melalui layanan dukungan resmi.
      </p>

      <p style="margin-top:25px;">
        Terima kasih atas perhatian Anda.
      </p>

      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/>
        <b>Tim Merchant Hub</b>
      </p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // HAPUS KEPEMILIKAN KIOS APPROVED
  // =========================
  async sendDeletionApproved(email: string, name: string, kioskName: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Penghapusan Kepemilikan Kios Disetujui',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Pengajuan Anda untuk menghapus kepemilikan kios telah 
        <b style="color:#0d9488;">disetujui</b>.
      </p>

      <!-- INFO BOX -->
      <div style="background:#f0fdfa;border-left:4px solid #0d9488;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Nama Kios:</b><br/>
          <span style="font-size:16px;color:#0d9488;">${kioskName}</span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Kepemilikan kios tersebut telah berhasil dihapus dari akun Anda dan kini 
        kios tersebut kembali tersedia untuk digunakan oleh merchant lain.
      </p>

      <p style="line-height:1.6;">
        Anda tidak lagi dapat mengakses atau mengelola kios tersebut melalui sistem.
      </p>

      <p style="line-height:1.6;">
        Terima kasih atas kerja sama Anda 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // HAPUS KEPEMILIKAN KIOS REJECT
  // =========================
  async sendDeletionRejected(
    email: string,
    name: string,
    kioskName: string,
    reason: string,
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Penghapusan Kios Ditolak',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    
    <!-- HEADER -->
    <div style="background:#0d9488;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Merchant Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Pengelolaan Merchant</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Pengajuan Anda untuk menghapus kepemilikan kios berikut:
      </p>

      <!-- INFO KIOS -->
      <div style="background:#f9fafb;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Nama Kios:</b><br/>
        ${kioskName}
      </div>

      <p style="line-height:1.6;">
        Dengan ini kami informasikan bahwa pengajuan tersebut 
        <b style="color:#dc2626;">ditolak</b>.
      </p>

      <!-- BOX ALASAN -->
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Alasan Penolakan:</b><br/>
          <span style="color:#b91c1c;">${reason}</span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Anda masih memiliki akses penuh terhadap kios tersebut dan tetap dapat
        mengelolanya seperti biasa.
      </p>

      <p style="line-height:1.6;">
        Jika diperlukan, Anda dapat mengajukan kembali permohonan penghapusan di kemudian hari.
      </p>

      <p style="line-height:1.6;">
        Terima kasih atas perhatian Anda 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Merchant Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  //============================== PROPERTY HUB ============================

  // =========================
  // VERIFIKASI EMAIL PROPERTY HUB
  // =========================
  async sendPropertyVerificationEmail(email: string, token: string) {
    const link = `http://localhost:3000/property-hub/verify-email?token=${token}`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Verifikasi Email Property Hub',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <!-- HEADER -->
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">
        Property Hub
      </h2>

      <p style="margin:5px 0 0;font-size:12px;">
        Sistem Pengelolaan Properti
      </p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">
        Verifikasi Akun Anda
      </h3>

      <p style="line-height:1.6;">
        Terima kasih telah melakukan pendaftaran pada
        <b>Property Hub</b>.
      </p>

      <p style="line-height:1.6;">
        Untuk mengaktifkan akun dan mulai menggunakan layanan
        pengelolaan properti, reservasi, serta fitur lainnya,
        silakan lakukan verifikasi email terlebih dahulu.
      </p>

      <p style="line-height:1.6;">
        Klik tombol di bawah ini untuk memverifikasi akun Anda:
      </p>

      <!-- BUTTON -->
      <div style="text-align:center;margin:25px 0;">
        <a
          href="${link}"
          style="
            background:#4274D9;
            color:#ffffff;
            padding:12px 24px;
            text-decoration:none;
            border-radius:6px;
            font-weight:bold;
            display:inline-block;
          "
        >
          Verifikasi Akun
        </a>
      </div>

      <p style="line-height:1.6;">
        Jika Anda tidak merasa melakukan pendaftaran akun pada
        Property Hub, silakan abaikan email ini.
      </p>

      <p style="line-height:1.6;">
        Demi keamanan akun, jangan membagikan tautan verifikasi
        ini kepada siapa pun.
      </p>

      <p style="line-height:1.6;">
        Kami senang menyambut Anda sebagai bagian dari
        Property Hub 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div
      style="
        background:#f9fafb;
        padding:15px;
        text-align:center;
        font-size:12px;
        color:#888;
      "
    >
      <p style="margin:0;">
        © ${new Date().getFullYear()} Property Hub
      </p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // PROPERTY OWNER VERIFICATION APPROVED
  // =========================
  async sendPropertyOwnerApproved(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Property Owner Disetujui',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <!-- HEADER -->
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Verifikasi Property Owner</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Selamat! Pengajuan Anda untuk menjadi
        <b style="color:#4274D9;">Property Owner</b> telah
        <b style="color:#16a34a;">disetujui</b>.
      </p>

      <p style="line-height:1.6;">
        Akun Anda kini memiliki akses sebagai Property Owner. Anda dapat mulai
        mengelola dan mempublikasikan properti melalui dashboard Property Hub.
      </p>

      <p style="line-height:1.6;margin-top:20px;">
        Terima kasih telah bergabung bersama kami 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // PROPERTY OWNER VERIFICATION REJECTED
  // =========================
  async sendPropertyOwnerRejected(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Property Owner Ditolak',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">

    <!-- HEADER -->
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Sistem Verifikasi Property Owner</p>
    </div>

    <!-- BODY -->
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>

      <p style="line-height:1.6;">
        Terima kasih telah mengajukan diri untuk menjadi Property Owner pada
        platform kami.
      </p>

      <p style="line-height:1.6;">
        Setelah melalui proses pemeriksaan dokumen, dengan ini kami informasikan
        bahwa pengajuan Anda <b style="color:#dc2626;">ditolak</b>.
      </p>

      <!-- BOX ALASAN -->
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Alasan Penolakan:</b><br/>
          <span style="color:#b91c1c;">${reason}</span>
        </p>
      </div>

      <p style="line-height:1.6;">
        Anda dapat memperbaiki data dan mengajukan kembali setelah memastikan
        seluruh dokumen dan informasi telah sesuai.
      </p>

      <ul style="padding-left:20px;line-height:1.8;color:#444;">
        <li>Data identitas sesuai KTP</li>
        <li>Nomor identitas (NIK) valid</li>
        <li>Foto KTP terlihat jelas</li>
        <li>Alamat sesuai data resmi</li>
      </ul>

      <p style="line-height:1.6;margin-top:20px;">
        Terima kasih atas perhatian dan kerja samanya 🙏
      </p>
    </div>

    <!-- FOOTER -->
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>

  </div>
</div>
`,
    });
  }

  // =========================
  // HELPER: format detail pengajuan property untuk email
  // =========================
  private buildPropertyDetailRows(details?: {
    applicationCode?: string | null;
    propertyType?: string | null;
    address?: string | null;
    rentalPrice?: number | string | null;
  }): string {
    if (!details) return '';

    const dash = '—';

    const formatRp = (v?: number | string | null) => {
      if (v === null || v === undefined || v === '') return dash;
      const n = typeof v === 'string' ? Number(v) : v;
      if (Number.isNaN(n)) return dash;
      return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(n);
    };

    const row = (label: string, value: string) => `
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:13px;width:40%;">${label}</td>
        <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:bold;">${value}</td>
      </tr>`;

    return `
      <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:8px;padding:8px;margin:18px 0;">
        ${row('Kode Pengajuan', details.applicationCode || dash)}
        ${row('Tipe Property', details.propertyType || dash)}
        ${row('Alamat', details.address || dash)}
        ${row('Harga Sewa', formatRp(details.rentalPrice))}
      </table>`;
  }

  // =========================
  // PENGAJUAN PROPERTY DISETUJUI
  // =========================
  async sendPropertyApplicationApproved(
    email: string,
    name: string,
    title: string,
    details?: {
      applicationCode?: string | null;
      propertyType?: string | null;
      address?: string | null;
      rentalPrice?: number | string | null;
    },
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Property Disetujui',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Pengajuan Property</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Pengajuan property Anda <b>"${title}"</b> telah
        <b style="color:#16a34a;">disetujui &amp; terverifikasi</b>. Property
        tersebut kini muncul di daftar <b>Property Saya</b>, dapat Anda kelola,
        dan tampil untuk publik.
      </p>
      ${this.buildPropertyDetailRows(details)}
      <p style="line-height:1.6;margin-top:20px;">Terima kasih 🙏</p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PENGAJUAN PROPERTY DITOLAK
  // =========================
  async sendPropertyApplicationRejected(
    email: string,
    name: string,
    title: string,
    reason: string,
    details?: {
      applicationCode?: string | null;
      propertyType?: string | null;
      address?: string | null;
      rentalPrice?: number | string | null;
    },
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Property Ditolak',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Pengajuan Property</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Mohon maaf, pengajuan property Anda <b>"${title}"</b> belum dapat kami
        setujui.
      </p>
      ${this.buildPropertyDetailRows(details)}
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <p style="margin:0;font-size:14px;">
          <b>Alasan Penolakan:</b><br/>
          <span style="color:#b91c1c;">${reason}</span>
        </p>
      </div>
      <p style="line-height:1.6;">
        Anda dapat memperbaiki data dan mengajukan kembali.
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PESANAN PROPERTY MASUK (ke owner)
  // =========================
  // Label kategori sewa dalam Bahasa Indonesia (satuan waktu).
  private rentalCategoryLabel(category: string): string {
    const map: Record<string, string> = {
      HOURLY: 'Jam',
      DAILY: 'Hari',
      MONTHLY: 'Bulan',
      YEARLY: 'Tahun',
    };
    return map[category] ?? category;
  }

  // Durasi + satuan yang sesuai kategori (mis. "3 jam", "5 hari").
  private formatRentalDuration(category: string, duration: number): string {
    const unit: Record<string, string> = {
      HOURLY: 'jam',
      DAILY: 'hari',
      MONTHLY: 'bulan',
      YEARLY: 'tahun',
    };
    const d = Number(duration) || 0;
    return `${d} ${unit[category] ?? ''}`.trim();
  }

  async sendPropertyOrderToOwner(
    email: string,
    name: string,
    details: {
      propertyTitle: string;
      customerName: string;
      customerPhone: string;
      customerEmail: string;
      rentalCategory: string;
      units: number;
      duration: number;
      totalPrice: number;
      startDate?: string | null;
      endDate?: string | null;
    },
  ) {
    const rp = (v: number) =>
      new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(v || 0);

    const periode =
      details.startDate || details.endDate
        ? `${details.startDate ?? '-'} s/d ${details.endDate ?? '-'}`
        : '-';

    const row = (label: string, value: string) => `
      <tr>
        <td style="padding:6px 0;color:#6b7280;font-size:13px;width:42%;">${label}</td>
        <td style="padding:6px 0;color:#111827;font-size:13px;font-weight:bold;">${value}</td>
      </tr>`;

    await this.transporter.sendMail({
      to: email,
      subject: 'Pesanan Property Baru',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Pesanan Baru</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Ada pesanan penyewaan baru untuk property
        <b>"${details.propertyTitle}"</b>.
      </p>
      <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:8px;padding:8px;margin:18px 0;">
        ${row('Pemesan', details.customerName)}
        ${row('Telepon', details.customerPhone)}
        ${row('Email', details.customerEmail)}
        ${row('Kategori', this.rentalCategoryLabel(details.rentalCategory))}
        ${row('Jumlah Unit', String(details.units))}
        ${row(
          'Durasi',
          this.formatRentalDuration(details.rentalCategory, details.duration),
        )}
        ${row('Periode', periode)}
        ${row('Estimasi Total', rp(details.totalPrice))}
      </table>
      <p style="line-height:1.6;">
        Tinjau dan konfirmasi pesanan ini pada menu <b>Pesanan Property</b>.
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PESANAN DISETUJUI (ke pemesan) + opsi pembayaran
  // =========================
  async sendPropertyOrderApprovedToCustomer(
    email: string,
    name: string,
    details: {
      propertyTitle: string;
      rentalCategory: string;
      units: number;
      duration: number;
      totalPrice: number;
      startDate?: string | null;
      endDate?: string | null;
      startTime?: string | null;
      endTime?: string | null;
    },
    paymentOptions: Array<{
      method: string;
      caption?: string | null;
      accountNumber?: string | null;
      bankName?: string | null;
      qrisUrl?: string | null;
    }>,
    message?: string | null,
  ) {
    const rp = (v: number) =>
      new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(v || 0);

    const periode =
      details.startTime && details.endTime
        ? `${details.startDate ?? '-'} (${details.startTime}–${details.endTime})`
        : details.startDate || details.endDate
          ? `${details.startDate ?? '-'} s/d ${details.endDate ?? '-'}`
          : '-';

    const paymentHtml =
      paymentOptions && paymentOptions.length
        ? paymentOptions
            .map((p) => {
              if (p.method === 'QRIS') {
                return `
                <div style="border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px;">
                  <b>QRIS</b>${p.caption ? ` — ${p.caption}` : ''}
                  ${
                    p.qrisUrl
                      ? `<br/><img src="${p.qrisUrl}" alt="QRIS" style="max-width:200px;margin-top:8px;border-radius:6px;"/>`
                      : ''
                  }
                </div>`;
              }
              return `
                <div style="border:1px solid #e5e7eb;border-radius:8px;padding:12px;margin-bottom:8px;">
                  <b>Transfer Bank${p.bankName ? ` — ${p.bankName}` : ''}</b><br/>
                  <span style="font-family:monospace;font-size:15px;">${p.accountNumber ?? '-'}</span>
                </div>`;
            })
            .join('')
        : '<p style="color:#6b7280;">Silakan hubungi pemilik untuk informasi pembayaran.</p>';

    const messageHtml = message
      ? `<div style="background:#f0fdfa;border-left:4px solid #4274D9;padding:12px;margin:16px 0;border-radius:6px;">
           <b>Pesan dari pemilik:</b><br/>${message}
         </div>`
      : '';

    await this.transporter.sendMail({
      to: email,
      subject: 'Pesanan Disetujui — Silakan Lakukan Pembayaran',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Konfirmasi Pesanan</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kabar baik! Pesanan Anda untuk <b>"${details.propertyTitle}"</b> telah
        <b style="color:#16a34a;">disetujui</b> dan unit siap. Mohon segera
        lakukan pembayaran melalui salah satu opsi berikut.
      </p>
      <table style="width:100%;border-collapse:collapse;background:#f9fafb;border-radius:8px;padding:8px;margin:16px 0;">
        <tr><td style="padding:5px 0;color:#6b7280;font-size:13px;">Kategori</td><td style="padding:5px 0;font-weight:bold;font-size:13px;">${this.rentalCategoryLabel(details.rentalCategory)}</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;font-size:13px;">Jumlah Unit</td><td style="padding:5px 0;font-weight:bold;font-size:13px;">${details.units}</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;font-size:13px;">Durasi</td><td style="padding:5px 0;font-weight:bold;font-size:13px;">${this.formatRentalDuration(details.rentalCategory, details.duration)}</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;font-size:13px;">Periode</td><td style="padding:5px 0;font-weight:bold;font-size:13px;">${periode}</td></tr>
        <tr><td style="padding:5px 0;color:#6b7280;font-size:13px;">Total Pembayaran</td><td style="padding:5px 0;font-weight:bold;font-size:14px;color:#4274D9;">${rp(details.totalPrice)}</td></tr>
      </table>
      ${messageHtml}
      <h4 style="margin:18px 0 8px;">Opsi Pembayaran</h4>
      ${paymentHtml}
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PESANAN DITOLAK (ke pemesan)
  // =========================
  async sendPropertyOrderRejectedToCustomer(
    email: string,
    name: string,
    propertyTitle: string,
    message?: string | null,
  ) {
    const messageHtml = message
      ? `<div style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px;margin:16px 0;border-radius:6px;">
           <b>Pesan dari pemilik:</b><br/><span style="color:#b91c1c;">${message}</span>
         </div>`
      : '';

    await this.transporter.sendMail({
      to: email,
      subject: 'Pesanan Tidak Dapat Diproses',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Status Pesanan</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Mohon maaf, pesanan Anda untuk <b>"${propertyTitle}"</b> belum dapat kami
        proses / tidak tersedia.
      </p>
      ${messageHtml}
      <p style="line-height:1.6;">
        Anda dapat mencoba memesan pada tanggal lain atau memilih property lain.
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // ROLE PROPERTY OWNER DISUSPEND
  // =========================
  async sendPropertyOwnerSuspended(
    email: string,
    name: string,
    reason?: string | null,
  ) {
    const reasonHtml = reason
      ? `<div style="background:#fef2f2;border-left:4px solid #dc2626;padding:12px;margin:16px 0;border-radius:6px;">
           <b>Alasan:</b><br/><span style="color:#b91c1c;">${reason}</span>
         </div>`
      : '';

    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Property Owner Disuspend',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Status Akun</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Role <b>Property Owner</b> pada akun Anda <b style="color:#dc2626;">disuspend</b>
        oleh admin. Selama disuspend, Anda tidak dapat masuk ke mode Property
        Owner maupun menggunakan fitur owner, dan property Anda tidak dapat
        dipesan oleh publik.
      </p>
      ${reasonHtml}
      <p style="line-height:1.6;">
        Anda tetap dapat menggunakan akun sebagai publik. Hubungi admin untuk
        informasi lebih lanjut.
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // ROLE PROPERTY OWNER DIBUKA SUSPEND-NYA
  // =========================
  async sendPropertyOwnerUnsuspended(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Suspend Akun Property Owner Dibuka',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Status Akun</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kabar baik! Suspend role <b>Property Owner</b> pada akun Anda telah
        <b style="color:#16a34a;">dibuka</b>. Anda kembali dapat masuk ke mode
        Property Owner dan menggunakan seluruh fitur owner.
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // AKUN PROPERTY DISUSPEND
  // =========================
  async sendPropertyUserBlocked(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Disuspend',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">Pemberitahuan Pembatasan Akses Akun</p>
    </div>
    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kami ingin memberitahukan bahwa akun Property Hub Anda saat ini telah
        <b style="color:#4274D9;">disuspend</b> oleh administrator. Selama
        periode ini Anda <b>tidak dapat masuk (login)</b> ke sistem.
      </p>
      <div style="background:#f0fdfa;border-left:4px solid #14b8a6;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Alasan Suspend:</b><br/>
        <span style="color:#0f766e;">${reason}</span>
      </div>
      <p style="line-height:1.6;">
        Apabila Anda merasa terjadi kekeliruan atau memerlukan klarifikasi,
        silakan menghubungi tim administrator.
      </p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // SUSPEND AKUN PROPERTY DIBUKA
  // =========================
  async sendPropertyUserUnblocked(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Telah Diaktifkan Kembali',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">Pemberitahuan Aktivasi Kembali Akun</p>
    </div>
    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kabar baik! Suspend pada akun Property Hub Anda telah
        <b style="color:#16a34a;">dibuka</b> dan akun kini dapat digunakan
        seperti biasa. Anda sudah dapat kembali masuk (login) ke sistem.
      </p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // AKUN PROPERTY DIHAPUS (SOFT DELETE, 30 HARI)
  // =========================
  async sendPropertyUserDeleted(email: string, name: string, reason: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Telah Dihapus',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">Pemberitahuan Penghapusan Akun</p>
    </div>
    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kami ingin memberitahukan bahwa akun Property Hub Anda telah
        <b style="color:#dc2626;">dihapus</b> oleh administrator.
      </p>
      <div style="background:#f0fdfa;border-left:4px solid #14b8a6;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Alasan Penghapusan:</b><br/>
        <span style="color:#0f766e;">${reason}</span>
      </div>
      <div style="background:#fffbeb;border-left:4px solid #f59e0b;padding:15px;margin:20px 0;border-radius:6px;">
        <span style="color:#92400e;">
          Akun Anda masih dapat <b>dipulihkan oleh admin dalam 30 hari</b>.
          Setelah 30 hari, akun akan dihapus secara permanen dari sistem dan
          tidak dapat dipulihkan kembali.
        </span>
      </div>
      <p style="line-height:1.6;">
        Apabila Anda memerlukan klarifikasi lebih lanjut, silakan menghubungi
        tim administrator.
      </p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // AKUN PROPERTY DIRESTORE
  // =========================
  async sendPropertyUserRestored(email: string, name: string) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Akun Anda Telah Dipulihkan',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:22px;text-align:center;">
      <h2 style="margin:0;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:14px;opacity:0.9;">Pemberitahuan Pemulihan Akun</p>
    </div>
    <div style="padding:30px;color:#374151;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Kabar baik! Akun Property Hub Anda telah
        <b style="color:#16a34a;">dipulihkan</b> oleh administrator dan kini
        dapat digunakan kembali. Anda sudah dapat masuk (login) seperti biasa.
      </p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PENGAJUAN PENGHAPUSAN PROPERTY DISETUJUI
  // =========================
  async sendPropertyDeletionApproved(
    email: string,
    name: string,
    propertyName: string,
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Penghapusan Property Disetujui',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Pemberitahuan Penghapusan Property</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Pengajuan Anda untuk menghapus property berikut telah
        <b style="color:#4274D9;">disetujui</b>.
      </p>
      <div style="background:#f0fdfa;border-left:4px solid #4274D9;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Nama Property:</b><br/>
        <span style="font-size:16px;color:#4274D9;">${propertyName}</span>
      </div>
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <span style="color:#b91c1c;">
          Property tersebut telah <b>dihapus secara permanen</b> dari sistem dan
          <b>tidak dapat dipulihkan</b>. Seluruh data terkait (pesanan, ulasan,
          foto, dan pembayaran) ikut terhapus.
        </span>
      </div>
      <p style="line-height:1.6;">Terima kasih atas kerja sama Anda.</p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }

  // =========================
  // PENGAJUAN PENGHAPUSAN PROPERTY DITOLAK
  // =========================
  async sendPropertyDeletionRejected(
    email: string,
    name: string,
    propertyName: string,
    reason: string,
  ) {
    await this.transporter.sendMail({
      to: email,
      subject: 'Pengajuan Penghapusan Property Ditolak',
      html: `
<div style="background:#f5f7f6;padding:30px 0;font-family:Arial, sans-serif;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 4px 10px rgba(0,0,0,0.05);">
    <div style="background:#4274D9;color:#ffffff;padding:20px;text-align:center;">
      <h2 style="margin:0;font-size:20px;">Property Hub</h2>
      <p style="margin:5px 0 0;font-size:12px;">Pemberitahuan Penghapusan Property</p>
    </div>
    <div style="padding:30px;color:#333;">
      <h3 style="margin-top:0;">Halo ${name},</h3>
      <p style="line-height:1.6;">
        Pengajuan Anda untuk menghapus property berikut:
      </p>
      <div style="background:#f9fafb;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Nama Property:</b><br/>${propertyName}
      </div>
      <p style="line-height:1.6;">
        Dengan ini kami informasikan bahwa pengajuan tersebut
        <b style="color:#dc2626;">ditolak</b>.
      </p>
      <div style="background:#fef2f2;border-left:4px solid #dc2626;padding:15px;margin:20px 0;border-radius:6px;">
        <b>Alasan Penolakan:</b><br/>
        <span style="color:#b91c1c;">${reason}</span>
      </div>
      <p style="line-height:1.6;">
        Property Anda tetap aktif dan tidak dihapus. Anda dapat mengajukan
        kembali di kemudian hari bila diperlukan.
      </p>
      <p style="margin-top:30px;font-size:14px;color:#6b7280;">
        Salam hormat,<br/><b>Tim Property Hub</b>
      </p>
    </div>
    <div style="background:#f9fafb;padding:15px;text-align:center;font-size:12px;color:#888;">
      <p style="margin:0;">© ${new Date().getFullYear()} Property Hub</p>
    </div>
  </div>
</div>
`,
    });
  }
}
