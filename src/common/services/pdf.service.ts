import PDFDocument from 'pdfkit';
import { Injectable } from '@nestjs/common';
import * as path from 'path';

@Injectable()
export class PdfService {
  // =========================
  // GENERATE NOMOR SURAT (SEMENTARA)
  // =========================
  public async generateDocumentNumber(): Promise<string> {
    const year = new Date().getFullYear();

    // 🔥 auto increment sederhana (sementara)
    if (!(global as any).docCounter) {
      (global as any).docCounter = 1;
    } else {
      (global as any).docCounter += 1;
    }

    const number = String((global as any).docCounter).padStart(3, '0');

    return `511 / ${number} / Disperdagin / ${year}`;
  }

  // =========================
  // PERSETUJUAN MENJADI MERCHANT
  // =========================
  async generateMerchantVerificationPDF({
    documentNumber,
    name,
    email,
    nik,
    nib,
    address,
    approvedAt,
  }: {
    documentNumber: string;

    name: string;

    email: string;

    nik: string;

    nib: string;

    address: string;

    approvedAt: Date;
  }): Promise<Buffer> {
    return new Promise(async (resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const month = String(approvedAt.getMonth() + 1).padStart(2, '0');

      const year = approvedAt.getFullYear();

      const officialNumber = `${documentNumber}/MH/MERCHANT/${month}/${year}`;

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const signaturePath = path.join(process.cwd(), 'assets/signature.png');

      // ======================================
      // HEADER KOP SURAT
      // ======================================

      const margin = 50;

      const pageWidth = doc.page.width;

      const logoWidth = 70;

      const logoY = 40;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;

      const textWidth = pageWidth - textStartX - margin;

      let headerY = logoY + 5;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, headerY, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const logoBottom = logoY + logoWidth;

      const textBottom = doc.y;

      const headerBottom = Math.max(logoBottom, textBottom);

      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.moveDown(2);

      // ======================================
      // CONTENT
      // ======================================

      const contentX = 80;

      doc.fontSize(12).text(`Nomor: ${officialNumber}`, contentX);

      doc.moveDown(2);

      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('SURAT PERSETUJUAN PEDAGANG', {
          align: 'center',
        });

      doc.moveDown(2);

      doc
        .font('Helvetica')
        .fontSize(12)
        .text(
          'Berdasarkan hasil verifikasi administrasi dan pemeriksaan kelengkapan dokumen yang telah dilakukan, dengan ini menerangkan bahwa:',
          contentX,
        );

      doc.moveDown();

      // ======================================
      // DATA PEDAGANG
      // ======================================

      const labelX = contentX;

      const colonX = contentX + 70;

      const valueX = contentX + 80;

      const rowGap = 16;

      let y = doc.y;

      const writeRow = (label: string, value: string) => {
        doc.text(label, labelX, y);

        doc.text(':', colonX, y);

        doc.text(value || '-', valueX, y);

        y += rowGap;
      };

      writeRow('Nama', name);

      writeRow('Email', email);

      writeRow('NIK', nik);

      writeRow('NIB', nib || '-');

      writeRow('Alamat', address);

      doc.y = y + 10;

      // ======================================
      // NARASI RESMI
      // ======================================

      doc.text(
        `Berdasarkan hasil verifikasi administrasi dan pemeriksaan dokumen yang telah dilakukan, Pemerintah Kota Bengkulu melalui Dinas Perindustrian dan Perdagangan menyatakan bahwa yang bersangkutan telah memenuhi persyaratan yang ditetapkan dan dinyatakan DITERIMA sebagai Pedagang yang terdaftar dalam Sistem Merchant Hub Kota Bengkulu.`,
        contentX,
        doc.y,
        {
          align: 'justify',
          indent: 20,
        },
      );

      doc.moveDown();

      doc.text(
        `Dengan diterbitkannya surat ini, yang bersangkutan berhak mengakses layanan yang tersedia sesuai ketentuan yang berlaku serta berkewajiban mematuhi seluruh peraturan dan menjaga ketertiban dalam menjalankan kegiatan usaha di lingkungan Kota Bengkulu. Surat ini diterbitkan untuk dipergunakan sebagaimana mestinya.`,
        contentX,
        doc.y,
        {
          align: 'justify',
          indent: 20,
        },
      );

      doc.moveDown(2);

      // ======================================
      // TANDA TANGAN
      // ======================================

      const date = approvedAt.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const blockWidth = 250;

      const blockX = doc.page.width - blockWidth - 70;

      doc.text(`Bengkulu, ${date}`, blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(0.5);

      doc.text('Kepala Dinas Perindustrian dan', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.text('Perdagangan Kota Bengkulu', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(1);

      doc.image(signaturePath, blockX + 80, doc.y, {
        width: 70,
      });

      doc.moveDown(1);

      const signY = doc.y;

      doc.y = signY + 70;

      doc.font('Helvetica-Bold').text('Mr. Alex SH.', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
        underline: true,
      });

      doc.font('Helvetica').text('NIP. 20051003 202703 1 004', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.end();
    });
  }

  // =========================
  // PERSETUJUAN MENJADI PROPERTY OWNER
  // =========================
  async generatePropertyOwnerVerificationPDF({
    documentNumber,
    name,
    email,
    nik,
    phone,
    address,
    approvedAt,
  }: {
    documentNumber: string;
    name: string;
    email: string;
    nik: string;
    phone: string;
    address: string;
    approvedAt: Date;
  }): Promise<Buffer> {
    return new Promise(async (resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const month = String(approvedAt.getMonth() + 1).padStart(2, '0');
      const year = approvedAt.getFullYear();
      const officialNumber = `${documentNumber}/PH/OWNER/${month}/${year}`;

      const logoPath = path.join(process.cwd(), 'assets/logo_property.png');
      const signaturePath = path.join(process.cwd(), 'assets/signature.png');

      // ======================================
      // HEADER KOP SURAT
      // ======================================

      const margin = 50;
      const pageWidth = doc.page.width;
      const logoWidth = 70;
      const logoY = 40;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin;
      let headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#0f172a')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.moveDown(2);

      // ======================================
      // CONTENT
      // ======================================

      const contentX = 80;
      doc.fillColor('#000000');
      doc.fontSize(12).text(`Nomor: ${officialNumber}`, contentX, lineY + 30);

      doc.moveDown(2);

      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('SURAT PERSETUJUAN PROPERTY OWNER', {
          align: 'center',
        });

      doc.moveDown(2);

      doc
        .font('Helvetica')
        .fontSize(12)
        .text(
          'Berdasarkan hasil verifikasi administrasi dan kelengkapan dokumen identitas, dengan ini menerangkan bahwa data di bawah ini:',
          contentX,
        );

      doc.moveDown();

      // ======================================
      // DATA PROPERTY OWNER
      // ======================================

      const labelX = contentX;
      const colonX = contentX + 90;
      const valueX = contentX + 100;
      const rowGap = 16;
      let y = doc.y;

      const writeRow = (label: string, value: string) => {
        doc.text(label, labelX, y);
        doc.text(':', colonX, y);
        doc.text(value || '-', valueX, y);
        y += rowGap;
      };

      writeRow('Nama Lengkap', name);
      writeRow('Email', email);
      writeRow('No. Handphone', phone);
      writeRow('NIK KTP', nik);

      doc.y = y + 10;

      // ======================================
      // NARASI RESMI
      // ======================================

      doc.text(
        `Telah memenuhi syarat dan kriteria yang ditetapkan oleh platform Property Hub, dan dengan ini dinyatakan RESMI TERDAFTAR sebagai Property Owner.`,
        contentX,
        doc.y,
        { align: 'justify', indent: 20 }
      );

      doc.moveDown();

      doc.text(
        `Surat persetujuan ini memberikan hak kepada yang bersangkutan untuk mulai mendaftarkan, mengelola, serta mempublikasikan properti di dalam sistem Property Hub sesuai dengan syarat dan ketentuan yang berlaku.`,
        contentX,
        doc.y,
        { align: 'justify', indent: 20 }
      );

      doc.moveDown(2);

      // ======================================
      // TANDA TANGAN
      // ======================================

      const date = approvedAt.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const blockWidth = 250;
      const blockX = doc.page.width - blockWidth - 70;

      doc.text(`Bengkulu, ${date}`, blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(0.5);

      doc.text('Head of Verification', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.text('Property Hub Indonesia', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(1);

      doc.image(signaturePath, blockX + 80, doc.y, {
        width: 70,
      });

      doc.moveDown(1);

      const signY = doc.y;
      doc.y = signY + 70;

      doc.font('Helvetica-Bold').text('Administrator Property Hub', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
        underline: true,
      });

      doc.font('Helvetica').text('ID: VERIF-001', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.end();
    });
  }

  //=================================================================================

  // =========================
  // GENERATE PDF PENGAJUAN KIOS
  // =========================
  async generateMerchantApprovalPDF(data: {
    name: string;
    nik: string;
    nib?: string;
    address: string;
    email?: string;
    kioskCode: string;
    businessName: string;
    product: string;
    category: string;
  }): Promise<Buffer> {
    return new Promise(async (resolve) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const nomorSurat = await this.generateDocumentNumber();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');
      const signaturePath = path.join(process.cwd(), 'assets/signature.png');

      // =========================
      // HEADER KOP SURAT RESMI
      // =========================

      const margin = 50;
      const pageWidth = doc.page.width;

      const logoWidth = 70;
      const logoY = 40;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin;

      let headerY = logoY + 5;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, headerY, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.moveDown(2);

      // =========================
      // CONTENT
      // =========================
      const contentX = 80;

      doc.fontSize(12).text(`Nomor: ${nomorSurat}`, contentX);

      doc.moveDown(2);

      doc
        .font('Helvetica-Bold')
        .fontSize(14)
        .text('SURAT PENERIMAAN PENGAJUAN KIOS', {
          align: 'center',
        });

      doc.moveDown(2);

      doc
        .font('Helvetica')
        .fontSize(12)
        .text(
          'Berdasarkan hasil verifikasi dan administrasi, dengan ini menerangkan bahwa:',
          contentX,
        );

      doc.moveDown();

      // =========================
      // DATA PEDAGANG
      // =========================
      const labelX = contentX;
      const colonX = contentX + 70;
      const valueX = contentX + 80;
      const rowGap = 16;

      let y = doc.y;

      const writeRow = (label: string, value: string) => {
        doc.text(label, labelX, y);
        doc.text(':', colonX, y);
        doc.text(value || '-', valueX, y);
        y += rowGap;
      };

      writeRow('Nama', data.name);
      writeRow('NIK', data.nik);
      writeRow('NIB', data.nib ?? '-');
      writeRow('Alamat', data.address);

      // 🔥 tambahan usaha
      writeRow('Kode Kios', data.kioskCode);
      writeRow('Nama Usaha', data.businessName);
      writeRow('Produk', data.product);
      writeRow('Kategori', data.category);

      doc.y = y + 10;

      // =========================
      // PARAGRAF
      // =========================
      doc.text(
        `Berdasarkan hasil verifikasi dan evaluasi terhadap dokumen serta data pengajuan yang telah disampaikan, Pemerintah Kota Bengkulu melalui Dinas Perindustrian dan Perdagangan menyatakan bahwa permohonan penggunaan kios atas nama tersebut di atas telah memenuhi persyaratan administrasi dan dinyatakan DITERIMA.`,
        contentX,
        doc.y,
        {
          align: 'justify',
          indent: 20,
        },
      );

      doc.moveDown();

      doc.text(
        `Dengan demikian, yang bersangkutan diberikan persetujuan untuk menempati dan menjalankan kegiatan usaha pada kios yang telah ditetapkan sebagaimana tercantum dalam surat ini. Persetujuan ini diberikan dengan ketentuan bahwa pemegang persetujuan wajib mematuhi seluruh peraturan perundang-undangan, ketentuan pengelolaan kawasan perdagangan, serta menjaga ketertiban dan kelancaran aktivitas usaha di lingkungan Kota Bengkulu.`,
        contentX,
        doc.y,
        {
          align: 'justify',
          indent: 20,
        },
      );

      doc.moveDown(2);

      // =========================
      // TTD
      // =========================
      const date = new Date().toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const blockWidth = 250;
      const blockX = doc.page.width - blockWidth - 70;

      doc.text(`Bengkulu, ${date}`, blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(0.5);

      doc.text('Kepala Dinas Perindustrian dan', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.text('Perdagangan Kota Bengkulu', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.moveDown(1);

      doc.image(signaturePath, blockX + 80, doc.y, { width: 70 });

      doc.moveDown(1);
      const signY = doc.y;
      doc.y = signY + 70;

      doc.font('Helvetica-Bold').text('Mr. Alex SH.', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
        underline: true,
      });

      doc.font('Helvetica').text('NIP. 20051003 202703 1 004', blockX, doc.y, {
        width: blockWidth,
        align: 'center',
      });

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF KELOLA PENGGUNA
  // =========================
  async generateUsersReport(
    data: any[],
    filters?: {
      status?: string;
      search?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));

      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      const now = new Date();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const truncateReason = (text?: string) => {
        if (!text) return '-';

        const words = text.trim().split(/\s+/);

        if (words.length <= 3) {
          return text;
        }

        return `${words.slice(0, 3).join(' ')}...`;
      };

      // =====================================
      // KOP SURAT
      // =====================================

      const margin = 30;

      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 20, {
        width: 60,
      });

      const textStartX = margin + 75;

      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 25, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 95;

      doc
        .moveTo(30, lineY)
        .lineTo(pageWidth - 30, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(30, lineY + 4)
        .lineTo(pageWidth - 30, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 20;

      // =====================================
      // JUDUL
      // =====================================

      doc.font('Helvetica-Bold').fontSize(18).text('LAPORAN DATA PENGGUNA', {
        align: 'center',
      });

      doc.moveDown(0.5);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Tanggal Cetak : ${now.toLocaleDateString('id-ID')}`, {
          align: 'right',
        });

      doc.text(
        `Waktu Cetak : ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`,
        {
          align: 'right',
        },
      );

      doc.moveDown();

      // =====================================
      // FILTER BOX
      // =====================================

      const boxY = doc.y;

      doc.rect(30, boxY, 760, 55).fillAndStroke('#F1F5F9', '#CBD5E1');

      doc.fillColor('black');

      doc.font('Helvetica-Bold').fontSize(10);

      doc.text(`Filter Status : ${filters?.status ?? 'SEMUA'}`, 45, boxY + 10);

      doc.text(`Pencarian : ${filters?.search ?? '-'}`, 280, boxY + 10);

      doc.text(`Total Data : ${data.length}`, 550, boxY + 10);

      doc.y = boxY + 75;

      // =====================================
      // HEADER TABEL
      // =====================================

      const drawHeader = () => {
        const y = doc.y;

        doc.rect(20, y, 790, 22).fillAndStroke('#DCEEFF', '#A5C8F0');

        doc.fillColor('black');

        doc.font('Helvetica-Bold').fontSize(8);

        doc.text('No', 25, y + 7);

        doc.text('User ID', 45, y + 7);

        doc.text('Nama', 110, y + 7);

        doc.text('Email', 190, y + 7);

        doc.text('No HP', 330, y + 7);

        doc.text('Role', 410, y + 7);

        doc.text('Status', 500, y + 7);

        doc.text('Tgl Block', 560, y + 7);

        doc.text('Alasan', 640, y + 7);

        doc.text('Dibuat', 730, y + 7);
        doc.y = y + 28;
      };

      const createTablePage = () => {
        doc.addPage();

        doc.y = 30;

        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#334155')
          .text('LAPORAN DATA PENGGUNA (LANJUTAN)', {
            align: 'center',
          });

        doc.moveDown(0.5);

        drawHeader();
      };

      drawHeader();

      // =====================================
      // DATA
      // =====================================

      doc.font('Helvetica').fontSize(8);

      data.forEach((user, index) => {
        const bottomLimit = doc.page.height - 60;

        if (doc.y + 35 > bottomLimit) {
          createTablePage();
        }

        const y = doc.y;

        const role = user.roles?.join(', ') || '-';

        const textY = y + 4;

        // NO
        doc.text(String(index + 1), 25, textY, {
          width: 15,
          lineBreak: false,
        });

        // USER CODE
        doc.text(user.userCode ?? '-', 45, textY, {
          width: 60,
          lineBreak: false,
        });

        // NAMA
        doc.text(user.name ?? '-', 110, textY, {
          width: 75,
          lineBreak: false,
        });

        // EMAIL
        doc.text(user.email ?? '-', 190, textY, {
          width: 130,
          lineBreak: false,
        });

        // PHONE
        doc.text(user.phone ?? '-', 330, textY, {
          width: 70,
          lineBreak: false,
        });

        // ROLE
        doc.text(role, 410, textY, {
          width: 80,
          lineBreak: false,
        });

        // STATUS
        doc.text(user.isBlocked ? 'BLOCKED' : 'ACTIVE', 500, textY, {
          width: 50,
          lineBreak: false,
        });

        // TANGGAL BLOCK
        doc.text(
          user.blockedAt
            ? new Date(user.blockedAt).toLocaleDateString('id-ID')
            : '-',
          560,
          textY,
          {
            width: 70,
            lineBreak: false,
          },
        );

        // ALASAN BLOCK
        doc.text(truncateReason(user.blockedReason), 640, textY, {
          width: 80,
          lineBreak: false,
        });

        // CREATED
        doc.text(
          user.created_at
            ? new Date(user.created_at).toLocaleDateString('id-ID')
            : '-',
          730,
          textY,
          {
            width: 60,
            lineBreak: false,
          },
        );

        const rowHeight = 24;

        doc
          .moveTo(20, y + rowHeight)
          .lineTo(810, y + rowHeight)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        doc.y = y + rowHeight + 8;
      });

      // =====================================
      // FOOTER
      // =====================================

      doc.moveDown(2);

      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Merchant Hub Pemerintah Kota Bengkulu',
          {
            align: 'center',
          },
        );

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF KELOLA PENGGUNA DETAIL
  // =========================
  async generateUserDetailReport(data: {
    id: string;
    userCode?: string | null;
    name: string;
    email: string;
    phone?: string | null;
    roles: string[];
    isVerified: boolean;
    isBlocked: boolean;
    blockedAt?: Date | null;
    blockedReason?: string | null;
    deletedAt?: Date | null;
    deletedReason?: string | null;
    createdAt?: Date | null;
    merchantProfile?: {
      nik?: string | null;
      nibNumber?: string | null;
      birthPlace?: string | null;
      birthDate?: Date | null;
      address?: string | null;
      verificationStatus?: string | null;
      accessStatus?: string | null;
      approvedAt?: Date | null;
      suspendedAt?: Date | null;
      suspendReason?: string | null;
    } | null;
  }): Promise<Buffer> {
    // Pastikan Anda sudah mengimport 'fs' dan 'path' di atas file
    const fs = require('fs');
    const path = require('path');
    const PDFDocument = require('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true, // Wajib diaktifkan untuk membuat penomoran halaman (footer) di akhir
    });

    const buffers: Buffer[] = [];

    doc.on('data', (chunk) => {
      buffers.push(chunk);
    });

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      const now = new Date();
      const documentNumber = `MH-USER-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      // Helper untuk format tanggal dan waktu
      const formatDateTime = (date?: Date | string | null) => {
        if (!date) return '-';
        const d = new Date(date);
        return (
          d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          d.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      const formatDateOnly = (date?: Date | string | null) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      };

      // ======================================
      // 1. KOP SURAT (HEADER)
      // ======================================
      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const margin = 50;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 40, {
        width: 70,
      });

      const textStartX = margin + 85;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 45, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 120;

      doc
        .moveTo(50, lineY)
        .lineTo(pageWidth - 50, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(50, lineY + 4)
        .lineTo(pageWidth - 50, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 25;

      // ======================================
      // 2. JUDUL DOKUMEN
      // ======================================

      // Lebar area konten adalah lebar halaman dikurangi margin kiri (50) dan kanan (50)
      const contentWidth = pageWidth - margin * 2;

      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('LAPORAN DETAIL DATA PENGGUNA', margin, doc.y, {
          width: contentWidth,
          align: 'center',
          underline: true,
        });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          width: contentWidth,
          align: 'center',
        });

      doc.moveDown(1);

      // ======================================
      // 3. HELPER UNTUK TABEL/BARIS DATA
      // ======================================
      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('black');
        doc.text(title.toUpperCase(), margin, doc.y);

        const currentY = doc.y + 2;
        doc
          .moveTo(margin, currentY)
          .lineTo(pageWidth - margin, currentY)
          .lineWidth(0.5)
          .stroke();
        doc.y = currentY + 8;
      };

      const drawRow = (label: string, value: string | null | undefined) => {
        doc.font('Helvetica').fontSize(10);
        const startY = doc.y;

        // Label (Kiri)
        doc.text(label, margin + 5, startY, { width: 150 });
        // Titik Dua (Tengah)
        doc.text(':', margin + 160, startY, { width: 10 });
        // Nilai (Kanan) - mendukung multiline text secara otomatis
        doc.text(value || '-', margin + 175, startY, {
          width: pageWidth - margin - 235,
          align: 'justify',
        });

        doc.moveDown(0.4); // Jarak antar baris
      };

      // ======================================
      // 4. KONTEN DATA PENGGUNA
      // ======================================
      drawSectionHeader('A. INFORMASI PENGGUNA');
      drawRow('ID Pengguna', data.userCode || '-');
      drawRow('Nama Lengkap', data.name);
      drawRow('Alamat Email', data.email);
      drawRow('Nomor Telepon', data.phone);
      drawRow('Hak Akses (Role)', data.roles.join(', '));
      drawRow(
        'Status Verifikasi Email',
        data.isVerified ? 'Terverifikasi' : 'Belum Terverifikasi',
      );

      drawSectionHeader('B. REKAM JEJAK & STATUS AKUN');
      drawRow(
        'Status Akun Saat Ini',
        data.isBlocked ? 'DIBLOKIR (BLOCKED)' : 'AKTIF (ACTIVE)',
      );
      drawRow('Tanggal Pendaftaran', formatDateTime(data.createdAt));

      if (data.isBlocked) {
        drawRow('Tanggal Diblokir', formatDateTime(data.blockedAt));
        drawRow('Alasan Pemblokiran', data.blockedReason);
      }
      if (data.deletedAt) {
        drawRow('Tanggal Dihapus', formatDateTime(data.deletedAt));
        drawRow('Alasan Penghapusan', data.deletedReason);
      }

      // ======================================
      // 5. KONTEN DATA MERCHANT (JIKA ADA)
      // ======================================
      if (data.merchantProfile) {
        drawSectionHeader('C. INFORMASI PROFIL MERCHANT');
        drawRow('Nomor Induk Kependudukan (NIK)', data.merchantProfile.nik);
        drawRow('Nomor Induk Berusaha (NIB)', data.merchantProfile.nibNumber);
        drawRow(
          'Tempat, Tanggal Lahir',
          `${data.merchantProfile.birthPlace || '-'}, ${formatDateOnly(data.merchantProfile.birthDate)}`,
        );
        drawRow('Alamat Lengkap', data.merchantProfile.address);
        drawRow(
          'Status Verifikasi Data',
          data.merchantProfile.verificationStatus,
        );
        drawRow('Status Akses Merchant', data.merchantProfile.accessStatus);

        if (data.merchantProfile.approvedAt) {
          drawRow(
            'Waktu Disetujui',
            formatDateTime(data.merchantProfile.approvedAt),
          );
        }
        if (data.merchantProfile.suspendedAt) {
          drawRow(
            'Waktu Disuspend',
            formatDateTime(data.merchantProfile.suspendedAt),
          );
          drawRow(
            'Alasan Penangguhan (Suspend)',
            data.merchantProfile.suspendReason,
          );
        }
      }

      // ======================================
      // 6. PENUTUP & KETERANGAN
      // ======================================
      doc.moveDown(1);
      doc.font('Helvetica').fontSize(10);
      doc.text(
        'Demikian laporan detail data pengguna ini dicetak secara otomatis melalui Sistem Merchant Hub. Seluruh data yang tercantum di atas merepresentasikan kondisi sesungguhnya di dalam database pada saat dokumen ini diterbitkan, dan dapat dipergunakan sebagaimana mestinya untuk kebutuhan administrasi, verifikasi, maupun audit.',
        margin,
        doc.y,
        { align: 'justify' },
      );

      // ======================================
      // 7. BLOK TANDA TANGAN
      // ======================================
      doc.moveDown(2);

      // Memastikan ada cukup ruang untuk tanda tangan agar tidak terpotong halaman
      if (doc.y > doc.page.height - 200) {
        doc.addPage();
      }

      const signWidth = 220;
      const signBlockX = pageWidth - signWidth - margin;

      doc.text(`Bengkulu, ${formatDateOnly(now)}`, signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });
      doc.moveDown(0.5);
      doc.text('Kepala Dinas Perindustrian dan', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });
      doc.text('Perdagangan Kota Bengkulu', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      doc.moveDown(0);

      const signaturePath = path.join(process.cwd(), 'assets/signature.png');
      if (fs.existsSync(signaturePath)) {
        doc.image(signaturePath, signBlockX + 75, doc.y, { width: 70 });
      }

      // Jarak manual untuk area ttd fisik/gambar
      doc.moveDown(6);

      doc.font('Helvetica-Bold').text('Mr. Alex SH.', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
        underline: true,
      });
      doc
        .font('Helvetica')
        .text('NIP. 20051003 202703 1 004', signBlockX, doc.y, {
          width: signWidth,
          align: 'center',
        });

      // ======================================
      // 8. FOOTER / PAGINATION MENGGUNAKAN BUFFER PAGES
      // ======================================
      const pages = doc.bufferedPageRange();

      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        const originalBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;

        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');

        doc.text(
          `Sistem Merchant Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          {
            align: 'left',
            lineBreak: false,
          },
        );

        doc.page.margins.bottom = originalBottomMargin;
      }

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF PENGAJUAN PENGHAPUSAN KIOS
  // =========================
  async generateDeletionReport(data: any[]): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));

      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const pageWidth = doc.page.width;

      // =====================================
      // KOP SURAT
      // =====================================

      doc.image(logoPath, 30, 20, {
        width: 60,
      });

      const textStartX = 105;

      const textWidth = pageWidth - textStartX - 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 25, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 95;

      doc
        .moveTo(30, lineY)
        .lineTo(pageWidth - 30, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(30, lineY + 4)
        .lineTo(pageWidth - 30, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 20;

      // =====================================
      // JUDUL
      // =====================================

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .text('LAPORAN RIWAYAT PENGHAPUSAN KIOS', {
          align: 'center',
        });

      doc.moveDown(0.5);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Tanggal Export : ${now.toLocaleDateString('id-ID')}`, {
          align: 'right',
        });

      doc.text(
        `Waktu Export : ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`,
        {
          align: 'right',
        },
      );

      doc.moveDown();

      // =====================================
      // INFO BOX
      // =====================================

      const boxY = doc.y;

      doc.rect(30, boxY, 760, 50).fillAndStroke('#F1F5F9', '#CBD5E1');

      doc.fillColor('black');

      doc.font('Helvetica-Bold').fontSize(10);

      doc.text(`Total Data : ${data.length}`, 45, boxY + 15);

      doc.text(`Dicetak : ${now.toLocaleDateString('id-ID')}`, 300, boxY + 15);

      doc.text(`Sistem : Merchant Hub`, 560, boxY + 15);

      doc.y = boxY + 70;

      // =====================================
      // HEADER TABEL
      // =====================================

      const drawHeader = () => {
        const y = doc.y;

        doc.rect(20, y, 790, 22).fillAndStroke('#DCEEFF', '#A5C8F0');

        doc.fillColor('black');

        doc.font('Helvetica-Bold').fontSize(8);

        doc.text('No', 25, y + 7);

        doc.text('Nama Merchant', 50, y + 7);

        doc.text('Email', 145, y + 7);

        doc.text('No HP', 290, y + 7);

        doc.text('Nama Usaha', 375, y + 7);

        doc.text('Kode Kios', 485, y + 7);

        doc.text('Nama Kios', 565, y + 7);

        doc.text('Status', 685, y + 7);

        doc.text('Tanggal', 745, y + 7);

        doc.y = y + 28;
      };

      drawHeader();

      // =====================================
      // DATA
      // =====================================

      doc.font('Helvetica').fontSize(8);

      data.forEach((item, index) => {
        if (doc.y > 520) {
          doc.addPage();

          doc.y = 30;

          drawHeader();
        }

        const y = doc.y;

        const textY = y + 4;

        doc.text(String(index + 1), 25, textY, {
          width: 20,
          lineBreak: false,
        });

        doc.text(item.name ?? '-', 50, textY, {
          width: 90,
          lineBreak: false,
        });

        doc.text(item.email ?? '-', 145, textY, {
          width: 140,
          lineBreak: false,
        });

        doc.text(item.phone ?? '-', 290, textY, {
          width: 80,
          lineBreak: false,
        });

        doc.text(item.businessName ?? '-', 375, textY, {
          width: 100,
          lineBreak: false,
        });

        doc.text(item.kioskCode ?? '-', 485, textY, {
          width: 70,
          lineBreak: false,
        });

        doc.text(item.kioskName ?? '-', 565, textY, {
          width: 110,
          lineBreak: false,
        });

        doc.text(item.status?.toUpperCase() ?? '-', 685, textY, {
          width: 55,
          lineBreak: false,
        });

        doc.text(
          item.createdAt
            ? new Date(item.createdAt).toLocaleDateString('id-ID')
            : '-',
          745,
          textY,
          {
            width: 60,
            lineBreak: false,
          },
        );

        const rowHeight = 24;

        doc
          .moveTo(20, y + rowHeight)
          .lineTo(810, y + rowHeight)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        doc.y = y + rowHeight + 8;
      });

      // =====================================
      // FOOTER
      // =====================================

      doc.moveDown(2);

      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Merchant Hub Pemerintah Kota Bengkulu',
          {
            align: 'center',
          },
        );

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF DETAIL RIWAYAT PENGHAPUSAN KIOS DETAIL
  // =========================
  async generateDeletionDetailPdf(data: {
    requestId: string;
    userId: string;
    merchantId?: string;
    name: string;
    email: string;
    phone?: string | null;
    nik?: string | null;
    nib?: string | null;
    birthPlace?: string | null;
    birthDate?: Date | null;
    address?: string | null;
    businessName?: string | null;
    businessDescription?: string | null;
    kioskId?: string | null;
    kioskCode?: string | null;
    kioskName?: string | null;
    status: string;
    reason?: string | null;
    createdAt?: Date | null;
    processedAt?: Date | null;
  }): Promise<Buffer> {
    const fs = require('fs');
    const path = require('path');
    const PDFDocument = require('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true, // Wajib diaktifkan untuk membuat penomoran halaman (footer) di akhir
    });

    const buffers: Buffer[] = [];

    doc.on('data', (chunk) => {
      buffers.push(chunk);
    });

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      const now = new Date();
      const documentNumber = `MH-DELETE-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      // ======================================
      // HELPER FORMAT TANGGAL
      // ======================================
      const formatDateTime = (date?: Date | string | null) => {
        if (!date) return '-';
        const d = new Date(date);
        return (
          d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          d.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      const formatDateOnly = (date?: Date | string | null) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      };

      // ======================================
      // 1. KOP SURAT (HEADER)
      // ======================================
      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const margin = 50;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 40, {
        width: 70,
      });

      const textStartX = margin + 85;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 45, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 120;

      doc
        .moveTo(50, lineY)
        .lineTo(pageWidth - 50, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(50, lineY + 4)
        .lineTo(pageWidth - 50, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 25;
      // ======================================
      // 2. JUDUL DOKUMEN
      // ======================================
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('LAPORAN RIWAYAT PENGHAPUSAN KIOS', margin, doc.y, {
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          align: 'center',
        });

      doc.moveDown(1.5);

      // ======================================
      // 3. HELPER UNTUK TABEL/BARIS DATA
      // ======================================
      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('black');
        doc.text(title.toUpperCase(), margin, doc.y);

        const currentY = doc.y + 2;
        doc
          .moveTo(margin, currentY)
          .lineTo(pageWidth - margin, currentY)
          .lineWidth(0.5)
          .stroke();
        doc.y = currentY + 8;
      };

      const drawRow = (label: string, value: string | null | undefined) => {
        doc.font('Helvetica').fontSize(10);

        // Cek jika posisi Y sudah terlalu bawah, buat halaman baru agar baris tidak terpotong
        if (doc.y > doc.page.height - 100) {
          doc.addPage();
        }

        const startY = doc.y;

        // Label (Kiri)
        doc.text(label, margin + 5, startY, { width: 150 });
        // Titik Dua (Tengah)
        doc.text(':', margin + 160, startY, { width: 10 });
        // Nilai (Kanan)
        doc.text(value || '-', margin + 175, startY, {
          width: pageWidth - margin - 235,
          align: 'justify',
        });

        doc.moveDown(0.4);
      };

      // ======================================
      // 4. KONTEN DATA MERCHANT
      // ======================================
      drawSectionHeader('A. INFORMASI MERCHANT');
      drawRow('ID User', data.userId);
      drawRow('ID Merchant', data.merchantId);
      drawRow('Nama Lengkap', data.name);
      drawRow('Email', data.email);
      drawRow('No Handphone', data.phone);
      drawRow('Nomor Induk Kependudukan', data.nik);
      drawRow('Nomor Induk Berusaha', data.nib);
      drawRow(
        'Tempat, Tanggal Lahir',
        `${data.birthPlace || '-'}, ${formatDateOnly(data.birthDate)}`,
      );
      drawRow('Alamat Lengkap', data.address);

      // ======================================
      // 5. KONTEN DATA KIOS
      // ======================================
      drawSectionHeader('B. INFORMASI KIOS');
      drawRow('Kode Kios', data.kioskCode);
      drawRow('Nama Kios', data.kioskName);
      drawRow('Nama Usaha', data.businessName);
      drawRow('Deskripsi Usaha', data.businessDescription);

      // ======================================
      // 6. KONTEN DATA PENGHAPUSAN
      // ======================================
      drawSectionHeader('C. INFORMASI PENGHAPUSAN');
      drawRow('ID Pengajuan (Request)', data.requestId);
      drawRow('Status Pengajuan', data.status);
      drawRow('Alasan Penghapusan', data.reason);
      drawRow('Waktu Diajukan', formatDateTime(data.createdAt));
      drawRow('Waktu Diproses', formatDateTime(data.processedAt));

      // ======================================
      // 7. RINGKASAN / PENUTUP
      // ======================================
      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10);
      doc.text(
        'Dokumen ini merupakan laporan resmi Merchant Hub yang memuat informasi riwayat penghapusan kios yang diajukan oleh merchant. Data yang tercantum meliputi identitas merchant, informasi kios, serta status dan alasan penghapusan yang tersimpan pada sistem Merchant Hub pada saat dokumen ini dibuat. Dokumen ini dapat digunakan untuk kebutuhan administrasi, audit, verifikasi internal, maupun arsip operasional.',
        margin,
        doc.y,
        { align: 'justify' },
      );

      // =======================================
      // 8. BLOK TANDA TANGAN
      // ======================================
      doc.moveDown(2); // Kurangi sedikit jarak dari teks ringkasan

      // Ubah angka 180 menjadi 140 agar tidak terlalu cepat membuat halaman baru
      if (doc.y > doc.page.height - 140) {
        doc.addPage();
      }

      const signWidth = 220;
      const signBlockX = pageWidth - signWidth - margin;

      doc.text(`Pekanbaru, ${formatDateOnly(now)}`, signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });
      doc.moveDown(0.5);
      doc.text('Administrator Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      doc.moveDown(0.5); // Kurangi jarak atas sebelum area gambar

      const signaturePath = path.join(
        process.cwd(),
        'assets/admin-signature.png',
      );
      if (fs.existsSync(signaturePath)) {
        doc.image(signaturePath, signBlockX + 75, doc.y, { width: 70 });
      }

      // Kurangi ruang kosong yang disisakan untuk tanda tangan dari 4.5 menjadi 3.5
      doc.moveDown(3.5);

      doc.font('Helvetica-Bold').text('Administrator', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
        underline: true,
      });
      doc.font('Helvetica').text('Sistem Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      // ======================================
      // 9. FOOTER / PAGINATION MENGGUNAKAN BUFFER PAGES
      // ======================================
      const pages = doc.bufferedPageRange();

      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);

        const originalBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;

        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');

        doc.text(
          `Sistem Merchant Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );

        doc.page.margins.bottom = originalBottomMargin;
      }

      // Selesai
      doc.end();
    });
  }

  // =========================
  // GENERATE PDF RIWAYAT PENGAJUAN KIOS
  // =========================

  async generateKioskApplicationsReport(
    data: any[],
    filter?: {
      status?: string;
      search?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));

      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const truncateText = (text?: string, maxWords = 3) => {
        if (!text) return '-';

        const words = text.trim().split(/\s+/);

        if (words.length <= maxWords) {
          return text;
        }

        return `${words.slice(0, maxWords).join(' ')}...`;
      };

      // =====================================
      // PAGE BARU (TABLE ONLY)
      // =====================================

      const createTablePage = () => {
        doc.addPage();

        doc.y = 30;

        drawHeader();
      };

      // =====================================
      // KOP SURAT
      // =====================================

      const margin = 30;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 20, {
        width: 60,
      });

      const textStartX = margin + 75;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 25, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 95;

      doc
        .moveTo(30, lineY)
        .lineTo(pageWidth - 30, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(30, lineY + 4)
        .lineTo(pageWidth - 30, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 20;

      // =====================================
      // JUDUL
      // =====================================

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .text('LAPORAN DATA PENGAJUAN KIOS', {
          align: 'center',
        });

      doc.moveDown(0.5);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Tanggal Cetak : ${now.toLocaleDateString('id-ID')}`, {
          align: 'right',
        });

      doc.text(
        `Waktu Cetak : ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`,
        {
          align: 'right',
        },
      );

      doc.moveDown();

      // =====================================
      // FILTER BOX
      // =====================================

      const boxY = doc.y;

      doc.rect(30, boxY, 760, 55).fillAndStroke('#F1F5F9', '#CBD5E1');

      doc.fillColor('black');

      doc.font('Helvetica-Bold').fontSize(10);

      doc.text(`Status Filter : ${filter?.status ?? 'SEMUA'}`, 45, boxY + 10);

      doc.text(`Pencarian : ${filter?.search ?? '-'}`, 280, boxY + 10);

      doc.text(`Total Data : ${data.length}`, 550, boxY + 10);

      doc.y = boxY + 75;

      // =====================================
      // HEADER TABLE
      // =====================================

      const drawHeader = () => {
        const y = doc.y;

        doc.rect(20, y, 790, 22).fillAndStroke('#DCEEFF', '#A5C8F0');

        doc.fillColor('black');

        doc.font('Helvetica-Bold').fontSize(7);

        doc.text('No', 25, y + 7);

        doc.text('Nama', 45, y + 7);

        doc.text('Email', 125, y + 7);

        doc.text('No HP', 245, y + 7);

        doc.text('Merchant ID', 315, y + 7);

        doc.text('Application ID', 390, y + 7);

        doc.text('Usaha', 470, y + 7);

        doc.text('Produk', 565, y + 7);

        doc.text('Kios', 655, y + 7);

        doc.text('Status', 735, y + 7);

        doc.y = y + 28;
      };

      drawHeader();

      // =====================================
      // DATA
      // =====================================

      doc.font('Helvetica').fontSize(7);

      data.forEach((item, index) => {
        if (doc.y > 520) {
          createTablePage();
        }

        const y = doc.y;
        const textY = y + 4;

        const rowHeight = 24;

        doc.text(String(index + 1), 25, textY, {
          width: 15,
          lineBreak: false,
        });

        doc.text(item.name ?? '-', 45, textY, {
          width: 75,
          lineBreak: false,
        });

        doc.text(item.email ?? '-', 125, textY, {
          width: 110,
          lineBreak: false,
        });

        doc.text(item.phone ?? '-', 245, textY, {
          width: 60,
          lineBreak: false,
        });

        doc.text(item.merchantId ?? '-', 315, textY, {
          width: 70,
          lineBreak: false,
        });

        doc.text(item.applicationId ?? '-', 390, textY, {
          width: 70,
          lineBreak: false,
        });

        doc.text(truncateText(item.businessName, 3), 470, textY, {
          width: 85,
          lineBreak: false,
        });

        doc.text(truncateText(item.products, 3), 565, textY, {
          width: 80,
          lineBreak: false,
        });

        doc.text(item.kioskCode ?? '-', 655, textY, {
          width: 70,
          lineBreak: false,
        });

        doc.text(item.status?.toUpperCase() ?? '-', 735, textY, {
          width: 60,
          lineBreak: false,
        });

        doc
          .moveTo(20, y + rowHeight)
          .lineTo(810, y + rowHeight)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        doc.y = y + rowHeight + 8;
      });

      // =====================================
      // FOOTER
      // =====================================

      doc.moveDown(2);

      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Merchant Hub Pemerintah Kota Bengkulu',
          {
            align: 'center',
          },
        );

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF DETAIL PENGAJUAN KIOS DETAIL
  // =========================

  async generateKioskApplicationDetailPdf(data: {
    applicationId: string;
    status: string;
    submittedAt?: Date | null;
    approvedAt?: Date | null;
    rejectedAt?: Date | null;
    rejectionReason?: string | null;
    // USER
    userId?: string;
    name?: string;
    email?: string;
    phone?: string | null;
    // MERCHANT
    merchantId?: string;
    nik?: string | null;
    nib?: string | null;
    birthPlace?: string | null;
    birthDate?: Date | null;
    address?: string | null;
    // USAHA
    businessName?: string | null;
    businessDescription?: string | null;
    products?: string | null;
    openHour?: string | null;
    closeHour?: string | null;
    facebook?: string | null;
    instagram?: string | null;
    tiktok?: string | null;
    // KIOS
    kioskCode?: string | null;
    kioskName?: string | null;
    categoryName?: string | null;
  }): Promise<Buffer> {
    const fs = require('fs');
    const path = require('path');
    const PDFDocument = require('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true, // Wajib diaktifkan untuk membuat penomoran halaman (footer) di akhir
    });

    const buffers: Buffer[] = [];

    doc.on('data', (chunk) => {
      buffers.push(chunk);
    });

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      const now = new Date();
      const documentNumber = `MH-KIOSK-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      // ======================================
      // HELPER FORMAT TANGGAL
      // ======================================
      const formatDateTime = (date?: Date | string | null) => {
        if (!date) return '-';
        const d = new Date(date);
        return (
          d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          d.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      const formatDateOnly = (date?: Date | string | null) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      };

      // ======================================
      // 1. KOP SURAT (HEADER)
      // ======================================
      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const margin = 50;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 40, {
        width: 70,
      });

      const textStartX = margin + 85;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 45, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 120;

      doc
        .moveTo(50, lineY)
        .lineTo(pageWidth - 50, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(50, lineY + 4)
        .lineTo(pageWidth - 50, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 25;

      // ======================================
      // 2. JUDUL DOKUMEN
      // ======================================
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('LAPORAN DETAIL PENGAJUAN KIOS', margin, doc.y, {
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          align: 'center',
        });

      doc.moveDown(1.5);

      // ======================================
      // 3. HELPER UNTUK TABEL/BARIS DATA
      // ======================================
      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('black');
        doc.text(title.toUpperCase(), margin, doc.y);

        const currentY = doc.y + 2;
        doc
          .moveTo(margin, currentY)
          .lineTo(pageWidth - margin, currentY)
          .lineWidth(0.5)
          .stroke();
        doc.y = currentY + 8;
      };

      const drawRow = (label: string, value: string | null | undefined) => {
        doc.font('Helvetica').fontSize(10);

        // Cek jika posisi Y sudah terlalu bawah, buat halaman baru agar baris tidak terpotong
        if (doc.y > doc.page.height - 100) {
          doc.addPage();
        }

        const startY = doc.y;

        // Label (Kiri)
        doc.text(label, margin + 5, startY, { width: 150 });
        // Titik Dua (Tengah)
        doc.text(':', margin + 160, startY, { width: 10 });
        // Nilai (Kanan)
        doc.text(value || '-', margin + 175, startY, {
          width: pageWidth - margin - 235,
          align: 'justify',
        });

        doc.moveDown(0.4);
      };

      // ======================================
      // 4. KONTEN DATA PENGGUNA & MERCHANT
      // ======================================
      drawSectionHeader('A. INFORMASI PENGGUNA');
      drawRow('ID Pengguna', data.userId);
      drawRow('Nama Lengkap', data.name);
      drawRow('Email', data.email);
      drawRow('No Handphone', data.phone);

      drawSectionHeader('B. INFORMASI MERCHANT');
      drawRow('ID Merchant', data.merchantId);
      drawRow('Nomor Induk Kependudukan', data.nik);
      drawRow('Nomor Induk Berusaha', data.nib);
      drawRow(
        'Tempat, Tanggal Lahir',
        `${data.birthPlace || '-'}, ${formatDateOnly(data.birthDate)}`,
      );
      drawRow('Alamat Lengkap', data.address);

      // ======================================
      // 5. KONTEN DATA USAHA
      // ======================================
      drawSectionHeader('C. INFORMASI USAHA');
      drawRow('Nama Usaha', data.businessName);
      drawRow('Produk Dijual', data.products);
      drawRow(
        'Jam Operasional',
        data.openHour && data.closeHour
          ? `${data.openHour} s/d ${data.closeHour}`
          : '-',
      );
      drawRow('Deskripsi Usaha', data.businessDescription);

      const sosmed = [
        data.facebook ? `FB: ${data.facebook}` : null,
        data.instagram ? `IG: ${data.instagram}` : null,
        data.tiktok ? `TikTok: ${data.tiktok}` : null,
      ]
        .filter(Boolean)
        .join(' | ');
      drawRow('Media Sosial', sosmed || '-');

      // ======================================
      // 6. KONTEN DATA KIOS
      // ======================================
      drawSectionHeader('D. INFORMASI KIOS');
      drawRow('Kategori Kios', data.categoryName);
      drawRow('Kode Kios', data.kioskCode);
      drawRow('Nama Kios', data.kioskName);

      // ======================================
      // 7. KONTEN DATA PENGAJUAN
      // ======================================
      drawSectionHeader('E. INFORMASI PENGAJUAN');
      drawRow('ID Pengajuan', data.applicationId);
      drawRow('Status', data.status ? data.status.toUpperCase() : '-');
      drawRow('Waktu Diajukan', formatDateTime(data.submittedAt));

      if (data.approvedAt) {
        drawRow('Waktu Disetujui', formatDateTime(data.approvedAt));
      }

      if (data.rejectedAt) {
        drawRow('Waktu Ditolak', formatDateTime(data.rejectedAt));
        drawRow('Alasan Penolakan', data.rejectionReason);
      }

      // ======================================
      // 8. RINGKASAN / PENUTUP
      // ======================================
      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10);
      doc.text(
        'Dokumen ini merupakan laporan resmi Merchant Hub yang memuat informasi lengkap terkait pengajuan kios oleh merchant. Laporan ini mencakup identitas pengguna, data merchant, informasi usaha, status pengajuan, serta informasi kios yang berkaitan dengan pengajuan tersebut. Data pada dokumen ini diambil langsung dari sistem pada saat dokumen dibuat dan dapat digunakan sebagai dokumen administrasi, verifikasi internal, maupun kebutuhan audit.',
        margin,
        doc.y,
        { align: 'justify' },
      );

      // =======================================
      // 9. BLOK TANDA TANGAN
      // ======================================
      doc.moveDown(2); // Kurangi sedikit jarak dari teks ringkasan

      // Ambang batas 140 agar tidak terlalu sensitif memicu halaman baru
      if (doc.y > doc.page.height - 140) {
        doc.addPage();
      }

      const signWidth = 220;
      const signBlockX = pageWidth - signWidth - margin;

      doc.text(`Pekanbaru, ${formatDateOnly(now)}`, signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });
      doc.moveDown(0.5);
      doc.text('Administrator Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      doc.moveDown(0.5);

      const signaturePath = path.join(
        process.cwd(),
        'assets/admin-signature.png',
      );
      if (fs.existsSync(signaturePath)) {
        doc.image(signaturePath, signBlockX + 75, doc.y, { width: 70 });
      }

      // Sisakan ruang kosong 3.5 baris (optimal agar tidak memakan ruang terlalu banyak)
      doc.moveDown(3.5);

      doc.font('Helvetica-Bold').text('Administrator', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
        underline: true,
      });
      doc.font('Helvetica').text('Sistem Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      // ======================================
      // 10. FOOTER / PAGINATION MENGGUNAKAN BUFFER PAGES
      // ======================================
      const pages = doc.bufferedPageRange();

      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);

        const originalBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;

        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');

        doc.text(
          `Sistem Merchant Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );

        doc.page.margins.bottom = originalBottomMargin;
      }

      doc.end();
    });
  }
  // =========================
  // GENERATE PDF MERCHANT MANAGEMENT DETAIL
  // =========================

  async generateMerchantManagementPdf(data: {
    merchantCode?: string | null;
    name: string;
    email: string;
    phone?: string | null;
    nik?: string | null;
    nib?: string | null;
    birthPlace?: string | null;
    birthDate?: Date | null;
    address?: string | null;
    accessStatus: string;
    approvedAt?: Date | null;
    suspendedAt?: Date | null;
    suspendReason?: string | null;

    kiosks: {
      code: string;
      name: string;
    }[];
  }): Promise<Buffer> {
    const fs = require('fs');
    const path = require('path');
    const PDFDocument = require('pdfkit');

    const doc = new PDFDocument({
      size: 'A4',
      margin: 50,
      bufferPages: true, // Wajib diaktifkan untuk membuat penomoran halaman (footer) di akhir
    });

    const buffers: Buffer[] = [];

    doc.on('data', (chunk) => {
      buffers.push(chunk);
    });

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });

      const now = new Date();
      const documentNumber = `MH-MERCHANT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      // ======================================
      // HELPER FORMAT TANGGAL
      // ======================================
      const formatDateTime = (date?: Date | string | null) => {
        if (!date) return '-';
        const d = new Date(date);
        return (
          d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          d.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      const formatDateOnly = (date?: Date | string | null) => {
        if (!date) return '-';
        return new Date(date).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      };

      // ======================================
      // 1. KOP SURAT (HEADER)
      // ======================================
      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const margin = 50;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 40, {
        width: 70,
      });

      const textStartX = margin + 85;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 45, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(11)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 120;

      doc
        .moveTo(50, lineY)
        .lineTo(pageWidth - 50, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(50, lineY + 4)
        .lineTo(pageWidth - 50, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 25;

      // ======================================
      // 2. JUDUL DOKUMEN
      // ======================================
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .text('LAPORAN DATA MERCHANT', margin, doc.y, {
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          align: 'center',
        });

      doc.moveDown(1.5);

      // ======================================
      // 3. HELPER UNTUK TABEL/BARIS DATA
      // ======================================
      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('black');
        doc.text(title.toUpperCase(), margin, doc.y);

        const currentY = doc.y + 2;
        doc
          .moveTo(margin, currentY)
          .lineTo(pageWidth - margin, currentY)
          .lineWidth(0.5)
          .stroke();
        doc.y = currentY + 8;
      };

      const drawRow = (label: string, value: string | null | undefined) => {
        doc.font('Helvetica').fontSize(10);

        // Cek jika posisi Y sudah terlalu bawah, buat halaman baru
        if (doc.y > doc.page.height - 100) {
          doc.addPage();
        }

        const startY = doc.y;

        // Label (Kiri)
        doc.text(label, margin + 5, startY, { width: 150 });
        // Titik Dua (Tengah)
        doc.text(':', margin + 160, startY, { width: 10 });
        // Nilai (Kanan)
        doc.text(value || '-', margin + 175, startY, {
          width: pageWidth - margin - 235,
          align: 'justify',
        });

        doc.moveDown(0.4);
      };

      // ======================================
      // 4. KONTEN DATA MERCHANT
      // ======================================
      drawSectionHeader('A. INFORMASI MERCHANT');
      drawRow('Kode Merchant', data.merchantCode);
      drawRow('Nama Lengkap', data.name);
      drawRow('Email', data.email);
      drawRow('No Handphone', data.phone);
      drawRow('Nomor Induk Kependudukan', data.nik);
      drawRow('Nomor Induk Berusaha', data.nib);
      drawRow(
        'Tempat, Tanggal Lahir',
        `${data.birthPlace || '-'}, ${formatDateOnly(data.birthDate)}`,
      );
      drawRow('Alamat Lengkap', data.address);

      // ======================================
      // 5. KONTEN STATUS MERCHANT
      // ======================================
      drawSectionHeader('B. STATUS MERCHANT');
      drawRow(
        'Status Akses',
        data.accessStatus ? data.accessStatus.toUpperCase() : '-',
      );
      drawRow('Waktu Disetujui', formatDateTime(data.approvedAt));

      if (data.suspendedAt) {
        drawRow('Waktu Disuspend', formatDateTime(data.suspendedAt));
        drawRow('Alasan Suspend', data.suspendReason);
      }

      // ======================================
      // 6. KONTEN DATA KIOS (TABEL)
      // ======================================
      drawSectionHeader('C. DAFTAR KIOS AKTIF');
      drawRow('Jumlah Kios Terdaftar', String(data.kiosks.length));

      doc.moveDown(0.5);

      if (data.kiosks && data.kiosks.length > 0) {
        // --- Header Tabel Kios ---
        doc.font('Helvetica-Bold').fontSize(10);

        // Pengecekan halaman baru sebelum membuat header tabel
        if (doc.y > doc.page.height - 100) {
          doc.addPage();
        }

        const tableHeaderY = doc.y;
        doc.text('No', margin + 5, tableHeaderY, { width: 30 });
        doc.text('Kode Kios', margin + 45, tableHeaderY, { width: 100 });
        doc.text('Nama Kios', margin + 155, tableHeaderY, { width: 250 });

        doc.moveDown(0.5);
        doc
          .moveTo(margin, doc.y)
          .lineTo(pageWidth - margin, doc.y)
          .lineWidth(0.5)
          .stroke();
        doc.moveDown(0.5);

        // --- Isi Tabel Kios ---
        doc.font('Helvetica').fontSize(10);
        data.kiosks.forEach((kiosk, index) => {
          // Pengecekan per baris agar jika kiosnya banyak, bisa lanjut ke halaman 2 dengan aman
          if (doc.y > doc.page.height - 100) {
            doc.addPage();
          }

          const rowY = doc.y;
          doc.text(String(index + 1), margin + 5, rowY, { width: 30 });
          doc.text(kiosk.code, margin + 45, rowY, { width: 100 });
          doc.text(kiosk.name, margin + 155, rowY, { width: 250 });

          doc.moveDown(0.5);
        });
      }

      // ======================================
      // 7. RINGKASAN / PENUTUP
      // ======================================
      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10);
      doc.text(
        'Dokumen ini merupakan laporan resmi Merchant Hub yang memuat informasi identitas merchant, status akses, serta daftar kios yang saat ini terdaftar dan terhubung dengan akun merchant tersebut. Data pada laporan ini diambil langsung dari sistem Merchant Hub pada saat dokumen dibuat dan dapat digunakan sebagai dokumen administrasi, verifikasi internal, maupun kebutuhan audit operasional.',
        margin,
        doc.y,
        { align: 'justify' },
      );

      // =======================================
      // 8. BLOK TANDA TANGAN
      // ======================================
      doc.moveDown(2);

      // Ambang batas 140 agar tidak memotong tanda tangan
      if (doc.y > doc.page.height - 140) {
        doc.addPage();
      }

      const signWidth = 220;
      const signBlockX = pageWidth - signWidth - margin;

      doc.text(`Pekanbaru, ${formatDateOnly(now)}`, signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });
      doc.moveDown(0.5);
      doc.text('Administrator Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      doc.moveDown(0.5);

      const signaturePath = path.join(
        process.cwd(),
        'assets/admin-signature.png',
      );
      if (fs.existsSync(signaturePath)) {
        doc.image(signaturePath, signBlockX + 75, doc.y, { width: 70 });
      }

      // Sisakan ruang kosong 3.5 baris (optimal)
      doc.moveDown(3.5);

      doc.font('Helvetica-Bold').text('Administrator', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
        underline: true,
      });
      doc.font('Helvetica').text('Sistem Merchant Hub', signBlockX, doc.y, {
        width: signWidth,
        align: 'center',
      });

      // ======================================
      // 9. FOOTER / PAGINATION
      // ======================================
      const pages = doc.bufferedPageRange();

      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);

        const originalBottomMargin = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;

        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');

        // Garis batas footer
        doc
          .moveTo(margin, doc.page.height - 45)
          .lineTo(pageWidth - margin, doc.page.height - 45)
          .lineWidth(0.5)
          .stroke();

        doc.text(
          `Sistem Merchant Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );

        doc.text(
          `Halaman ${i + 1} dari ${pages.count}`,
          margin,
          doc.page.height - 35,
          { align: 'right', lineBreak: false },
        );

        doc.page.margins.bottom = originalBottomMargin;
      }

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF MERCHANT MANAGEMENT
  // =========================

  async generateMerchantManagementReport(
    merchants: {
      merchantCode?: string | null;
      name: string;
      email: string;
      phone?: string | null;
      nik?: string | null;
      nib?: string | null;
      birthPlace?: string | null;
      birthDate?: Date | null;
      address?: string | null;
      accessStatus: string;
      approvedAt?: Date | null;
      suspendedAt?: Date | null;
      suspendReason?: string | null;
      kioskCount: number;
      kioskCodes: string;
      kioskNames: string;
    }[],
    filters?: {
      search?: string;
      status?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const truncateText = (text: string | null | undefined, maxWords = 3) => {
        if (!text) return '-';

        const words = text.trim().split(/\s+/);

        if (words.length <= maxWords) {
          return text;
        }

        return `${words.slice(0, maxWords).join(' ')}...`;
      };
      // =====================================
      // PAGE TABLE ONLY
      // =====================================

      const createTablePage = () => {
        doc.addPage();

        doc.y = 30;

        drawHeader();
      };

      // =====================================
      // KOP SURAT
      // =====================================

      const margin = 30;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 20, {
        width: 60,
      });

      const textStartX = margin + 75;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 25, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 95;

      doc
        .moveTo(30, lineY)
        .lineTo(pageWidth - 30, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(30, lineY + 4)
        .lineTo(pageWidth - 30, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 20;

      // =====================================
      // JUDUL
      // =====================================

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .text('LAPORAN MANAJEMEN MERCHANT', {
          align: 'center',
        });

      doc.moveDown(0.5);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Tanggal Cetak : ${now.toLocaleDateString('id-ID')}`, {
          align: 'right',
        });

      doc.text(
        `Waktu Cetak : ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`,
        {
          align: 'right',
        },
      );

      doc.moveDown();

      // =====================================
      // FILTER BOX
      // =====================================

      const boxY = doc.y;

      doc.rect(30, boxY, 760, 55).fillAndStroke('#F1F5F9', '#CBD5E1');

      doc.fillColor('black');

      doc.font('Helvetica-Bold').fontSize(10);

      doc.text(`Status Filter : ${filters?.status ?? 'SEMUA'}`, 45, boxY + 10);

      doc.text(`Pencarian : ${filters?.search ?? '-'}`, 280, boxY + 10);

      doc.text(`Total Merchant : ${merchants.length}`, 550, boxY + 10);

      doc.y = boxY + 75;

      // =====================================
      // HEADER TABLE
      // =====================================

      const drawHeader = () => {
        const y = doc.y;

        doc.rect(20, y, 790, 22).fillAndStroke('#DCEEFF', '#A5C8F0');

        doc.fillColor('black');

        doc.font('Helvetica-Bold').fontSize(7);

        doc.text('No', 25, y + 7);

        doc.text('Merchant ID', 45, y + 7);

        doc.text('Nama', 120, y + 7);

        doc.text('Email', 205, y + 7);

        doc.text('HP', 325, y + 7);

        doc.text('NIK', 395, y + 7);

        doc.text('Status', 520, y + 7);

        doc.text('Jumlah', 585, y + 7);

        doc.text('Kode Kios', 640, y + 7);

        doc.text('Nama Kios', 730, y + 7);

        doc.y = y + 28;
      };

      drawHeader();

      // =====================================
      // DATA
      // =====================================

      doc.font('Helvetica').fontSize(7);

      merchants.forEach((merchant, index) => {
        if (doc.y > 520) {
          createTablePage();
        }

        const y = doc.y;
        const textY = y + 4;

        const rowHeight = 24;
        doc.text(String(index + 1), 25, textY, {
          width: 15,
          lineBreak: false,
        });

        doc.text(merchant.merchantCode ?? '-', 45, textY, {
          width: 65,
          lineBreak: false,
        });

        doc.text(merchant.name ?? '-', 120, textY, {
          width: 75,
          lineBreak: false,
        });

        doc.text(merchant.email ?? '-', 205, textY, {
          width: 110,
          lineBreak: false,
        });

        doc.text(merchant.phone ?? '-', 325, textY, {
          width: 60,
          lineBreak: false,
        });

        doc.text(truncateText(merchant.nik, 2), 395, textY, {
          width: 110,
          lineBreak: false,
        });

        doc.text(merchant.accessStatus?.toUpperCase() ?? '-', 520, textY, {
          width: 55,
          lineBreak: false,
        });

        doc.text(String(merchant.kioskCount ?? 0), 585, textY, {
          width: 40,
          lineBreak: false,
        });

        doc.text(truncateText(merchant.kioskCodes, 3), 640, textY, {
          width: 80,
          lineBreak: false,
        });

        doc.text(truncateText(merchant.kioskNames, 3), 730, textY, {
          width: 70,
          lineBreak: false,
        });

        doc
          .moveTo(20, y + rowHeight)
          .lineTo(810, y + rowHeight)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        doc.y = y + rowHeight + 8;
      });

      // =====================================
      // FOOTER
      // =====================================

      doc.moveDown(2);

      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Merchant Hub Pemerintah Kota Bengkulu',
          {
            align: 'center',
          },
        );

      doc.end();
    });
  }

  // =========================
  // GENERATE PDF RIWAYAT USER DIHAPUS BANYAK
  // =========================

  async generateDeletedUsersReport(
    data: {
      id: string;

      name: string;

      email: string;

      phone?: string | null;

      roles?: string;

      status: string;

      blockedAt?: Date | null;

      blockedReason?: string | null;

      deletedAt?: Date | null;

      deletedReason?: string | null;

      createdAt?: Date | null;

      remainingDays: number;

      permanentDeleteDate?: Date | null;
    }[],
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];

      doc.on('data', buffers.push.bind(buffers));

      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();

      const logoPath = path.join(process.cwd(), 'assets/logo.png');

      const truncateText = (text?: string | null, maxWords = 3) => {
        if (!text) return '-';

        const words = text.trim().split(/\s+/);

        if (words.length <= maxWords) {
          return text;
        }

        return `${words.slice(0, maxWords).join(' ')}...`;
      };
      const margin = 30;
      const pageWidth = doc.page.width;

      doc.image(logoPath, margin, 20, {
        width: 60,
      });

      const textStartX = margin + 75;
      const textWidth = pageWidth - textStartX - margin;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('PEMERINTAH KOTA BENGKULU', textStartX, 25, {
          width: textWidth,
          align: 'center',
        });

      doc.fontSize(18).text('DINAS PERINDUSTRIAN DAN PERDAGANGAN', {
        width: textWidth,
        align: 'center',
      });

      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Jalan Hibrida XV No.26 Kel. Sidomulyo Bengkulu', {
          width: textWidth,
          align: 'center',
        });

      doc.text('Telp. 0736-51160', {
        width: textWidth,
        align: 'center',
      });

      const lineY = 95;

      doc
        .moveTo(30, lineY)
        .lineTo(pageWidth - 30, lineY)
        .lineWidth(2)
        .stroke();

      doc
        .moveTo(30, lineY + 4)
        .lineTo(pageWidth - 30, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.y = lineY + 20;

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .text('LAPORAN RIWAYAT PENGHAPUSAN PENGGUNA', {
          align: 'center',
        });

      doc.moveDown(0.5);

      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Tanggal Cetak : ${now.toLocaleDateString('id-ID')}`, {
          align: 'right',
        });

      doc.text(
        `Waktu Cetak : ${now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })}`,
        {
          align: 'right',
        },
      );

      doc.moveDown();

      const boxY = doc.y;

      doc.rect(30, boxY, 760, 55).fillAndStroke('#F1F5F9', '#CBD5E1');

      doc.fillColor('black');

      doc.font('Helvetica-Bold').fontSize(10);

      doc.text(`Total Data : ${data.length}`, 45, boxY + 10);

      doc.text('Retensi Data : 30 Hari', 300, boxY + 10);

      doc.text('Status : DELETED USERS', 550, boxY + 10);

      doc.y = boxY + 75;
      // =====================================
      // TABLE HEADER
      // =====================================
      const drawHeader = () => {
        const y = doc.y;

        doc.rect(20, y, 790, 22).fillAndStroke('#DCEEFF', '#A5C8F0');

        doc.fillColor('black');

        doc.font('Helvetica-Bold').fontSize(7);

        doc.text('No', 25, y + 7);

        doc.text('Nama', 45, y + 7);

        doc.text('Email', 135, y + 7);

        doc.text('Role', 265, y + 7);

        doc.text('Status', 345, y + 7);

        doc.text('Deleted', 415, y + 7);

        doc.text('Sisa Hari', 505, y + 7);

        doc.text('Permanent', 585, y + 7);

        doc.text('Alasan Delete', 685, y + 7);

        doc.y = y + 28;
      };

      drawHeader();

      const createTablePage = () => {
        doc.addPage();

        doc.y = 30;

        drawHeader();
      };

      // =====================================
      // DATA
      // =====================================

      doc.font('Helvetica').fontSize(7);

      data.forEach((user, index) => {
        if (doc.y > 520) {
          createTablePage();
        }

        const y = doc.y;

        const textY = y + 4;

        const rowHeight = 24;

        doc.text(String(index + 1), 25, textY, {
          width: 15,
          lineBreak: false,
        });

        doc.text(user.name ?? '-', 45, textY, {
          width: 80,
          lineBreak: false,
        });

        doc.text(user.email ?? '-', 135, textY, {
          width: 120,
          lineBreak: false,
        });

        doc.text(user.roles ?? '-', 265, textY, {
          width: 70,
          lineBreak: false,
        });

        doc.text(user.status ?? '-', 345, textY, {
          width: 60,
          lineBreak: false,
        });

        doc.text(
          user.deletedAt
            ? new Date(user.deletedAt).toLocaleDateString('id-ID')
            : '-',
          415,
          textY,
          {
            width: 80,
            lineBreak: false,
          },
        );

        doc.text(`${user.remainingDays} Hari`, 505, textY, {
          width: 60,
          lineBreak: false,
        });

        doc.text(
          user.permanentDeleteDate
            ? new Date(user.permanentDeleteDate).toLocaleDateString('id-ID')
            : '-',
          585,
          textY,
          {
            width: 80,
            lineBreak: false,
          },
        );

        doc.text(truncateText(user.deletedReason, 3), 685, textY, {
          width: 100,
          lineBreak: false,
        });

        doc
          .moveTo(20, y + rowHeight)
          .lineTo(810, y + rowHeight)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();

        doc.y = y + rowHeight + 8;
      });
      // =====================================
      // FOOTER
      // =====================================

      doc.moveDown(2);

      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Merchant Hub Pemerintah Kota Bengkulu',
          {
            align: 'center',
          },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — LAPORAN DATA PENGGUNA (SELURUH)
  // =========================================================
  async generatePropertyUsersReport(
    data: any[],
    filters?: { status?: string; search?: string },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 3) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      // ===== HEADER PROPERTY HUB =====
      doc.rect(0, 0, pageWidth, 70).fill('#0d9488');
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('PROPERTY HUB', 30, 20, { align: 'left' });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Sistem Manajemen Property', 30, 45, { align: 'left' });
      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - 230,
          30,
          { width: 200, align: 'right' },
        );

      doc.fillColor('black');
      doc.y = 90;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('LAPORAN DATA PENGGUNA', 30, doc.y, {
          width: pageWidth - 60,
          align: 'center',
        });

      doc.moveDown(0.8);

      // ===== FILTER BOX =====
      const boxY = doc.y;
      doc.rect(30, boxY, pageWidth - 60, 28).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(10);
      doc.text(
        `Filter Status : ${filters?.status?.toUpperCase() || 'SEMUA'}`,
        45,
        boxY + 9,
      );
      doc.text(`Pencarian : ${filters?.search || '-'}`, 300, boxY + 9);
      doc.text(`Total Data : ${data.length}`, pageWidth - 180, boxY + 9);
      doc.y = boxY + 45;

      // ===== TABEL =====
      const cols = [
        { key: 'no', label: 'No', x: 30, w: 25 },
        { key: 'name', label: 'Nama', x: 55, w: 110 },
        { key: 'email', label: 'Email', x: 165, w: 165 },
        { key: 'phone', label: 'No HP', x: 330, w: 95 },
        { key: 'role', label: 'Role', x: 425, w: 105 },
        { key: 'status', label: 'Status', x: 530, w: 60 },
        { key: 'blockedAt', label: 'Tgl Suspend', x: 590, w: 80 },
        { key: 'reason', label: 'Alasan', x: 670, w: 90 },
        { key: 'createdAt', label: 'Dibuat', x: 760, w: 55 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.rect(30, y, pageWidth - 60, 22).fillAndStroke('#0d9488', '#0d9488');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) =>
          doc.text(c.label, c.x + 3, y + 7, { width: c.w - 4, lineBreak: false }),
        );
        doc.fillColor('black');
        doc.y = y + 26;
      };

      drawHeader();
      doc.font('Helvetica').fontSize(8);

      data.forEach((u, i) => {
        if (doc.y + 24 > doc.page.height - 50) {
          doc.addPage();
          doc.y = 40;
          drawHeader();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        const textY = y + 4;
        const val: Record<string, string> = {
          no: String(i + 1),
          name: u.name ?? '-',
          email: u.email ?? '-',
          phone: u.phone ?? '-',
          role: Array.isArray(u.roles) ? u.roles.join(', ') : '-',
          status: u.isBlocked ? 'SUSPEND' : 'AKTIF',
          blockedAt: u.blockedAt
            ? new Date(u.blockedAt).toLocaleDateString('id-ID')
            : '-',
          reason: truncate(u.blockedReason),
          createdAt: u.createdAt
            ? new Date(u.createdAt).toLocaleDateString('id-ID')
            : '-',
        };
        cols.forEach((c) =>
          doc.text(val[c.key], c.x + 3, textY, {
            width: c.w - 4,
            lineBreak: false,
          }),
        );
        doc
          .moveTo(30, y + 22)
          .lineTo(pageWidth - 30, y + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc.y = y + 28;
      });

      doc.moveDown(2);
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Property Hub',
          30,
          doc.y,
          { align: 'center', width: pageWidth - 60 },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — LAPORAN DETAIL DATA PENGGUNA
  // =========================================================
  async generatePropertyUserDetailReport(data: {
    id: string;
    name: string;
    email: string;
    phone?: string | null;
    roles: string[];
    isVerified: boolean;
    isBlocked: boolean;
    blockedAt?: Date | null;
    blockedReason?: string | null;
    deletedAt?: Date | null;
    deletedReason?: string | null;
    createdAt?: Date | null;
  }): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const margin = 50;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - margin * 2;
      const documentNumber = `PH-USER-${now.getFullYear()}${String(
        now.getMonth() + 1,
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      const formatDateTime = (d?: Date | string | null) => {
        if (!d) return '-';
        const x = new Date(d);
        return (
          x.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          x.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 150;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 150,
          logoY + 20,
          { width: 150, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('LAPORAN DETAIL DATA PENGGUNA', margin, doc.y, {
          width: contentWidth,
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          width: contentWidth,
          align: 'center',
        });

      doc.moveDown(1);

      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#2563eb');
        doc.text(title.toUpperCase(), margin, doc.y);
        const cy = doc.y + 2;
        doc
          .moveTo(margin, cy)
          .lineTo(pageWidth - margin, cy)
          .lineWidth(0.5)
          .strokeColor('#2563eb')
          .stroke();
        doc.fillColor('black');
        doc.y = cy + 8;
      };

      const drawRow = (label: string, value?: string | null) => {
        doc.font('Helvetica').fontSize(10).fillColor('black');
        const startY = doc.y;
        doc.text(label, margin + 5, startY, { width: 160 });
        doc.text(':', margin + 170, startY, { width: 10 });
        doc.text(value || '-', margin + 185, startY, {
          width: pageWidth - margin - 245,
          align: 'justify',
        });
        doc.moveDown(0.4);
      };

      drawSectionHeader('A. Informasi Pengguna');
      drawRow('ID Pengguna', data.id);
      drawRow('Nama Lengkap', data.name);
      drawRow('Alamat Email', data.email);
      drawRow('Nomor Telepon', data.phone ?? '-');
      drawRow('Hak Akses (Role)', data.roles?.join(', ') || '-');
      drawRow(
        'Status Verifikasi Email',
        data.isVerified ? 'Terverifikasi' : 'Belum Terverifikasi',
      );

      drawSectionHeader('B. Rekam Jejak & Status Akun');
      drawRow('Status Akun Saat Ini', data.isBlocked ? 'DISUSPEND' : 'AKTIF');
      drawRow('Tanggal Pendaftaran', formatDateTime(data.createdAt));
      if (data.isBlocked) {
        drawRow('Tanggal Disuspend', formatDateTime(data.blockedAt));
        drawRow('Alasan Suspend', data.blockedReason ?? '-');
      }
      if (data.deletedAt) {
        drawRow('Tanggal Dihapus', formatDateTime(data.deletedAt));
        drawRow('Alasan Penghapusan', data.deletedReason ?? '-');
      }

      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10).fillColor('black');
      doc.text(
        'Demikian dokumen detail data pengguna ini dicetak secara otomatis melalui Sistem Property Hub. Seluruh data yang tersaji merepresentasikan kondisi faktual pada saat dokumen diterbitkan. Dokumen ini sah dan dapat dipergunakan untuk berbagai kebutuhan administrasi, audit, maupun keperluan resmi lainnya sebagaimana mestinya.',
        margin,
        doc.y,
        { align: 'justify', width: contentWidth, lineGap: 4 },
      );

      // ===== FOOTER =====
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        const ob = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');
        doc.text(
          `Sistem Property Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );
        doc.page.margins.bottom = ob;
      }

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — LAPORAN DATA PROPERTY OWNER (SELURUH)
  // =========================================================
  async generatePropertyOwnersReport(data: any[]): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 4) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 30;
      const margin = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 150;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 150,
          logoY + 20,
          { width: 150, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('LAPORAN DATA PROPERTY OWNER', 30, doc.y, {
          width: pageWidth - 60,
          align: 'center',
        });

      doc.moveDown(0.8);

      const boxY = doc.y;
      doc.rect(30, boxY, pageWidth - 60, 28).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(10);
      doc.text(`Total Data : ${data.length}`, 45, boxY + 9);
      doc.text(`Sistem : Property Hub`, pageWidth - 200, boxY + 9);
      doc.y = boxY + 45;

      const cols = [
        { key: 'no', label: 'No', x: 30, w: 25 },
        { key: 'name', label: 'Nama', x: 55, w: 105 },
        { key: 'email', label: 'Email', x: 160, w: 150 },
        { key: 'phone', label: 'No HP', x: 310, w: 80 },
        { key: 'identityNumber', label: 'NIK', x: 390, w: 95 },
        { key: 'address', label: 'Alamat', x: 485, w: 130 },
        { key: 'status', label: 'Status', x: 615, w: 70 },
        { key: 'verifiedAt', label: 'Tgl Verifikasi', x: 685, w: 80 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.rect(30, y, pageWidth - 60, 22).fillAndStroke('#2563eb', '#2563eb');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) =>
          doc.text(c.label, c.x + 3, y + 7, { width: c.w - 4, lineBreak: false }),
        );
        doc.fillColor('black');
        doc.y = y + 26;
      };

      drawHeader();
      doc.font('Helvetica').fontSize(8);

      data.forEach((o, i) => {
        if (doc.y + 24 > doc.page.height - 50) {
          doc.addPage();
          doc.y = 40;
          drawHeader();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        const textY = y + 4;
        const val: Record<string, string> = {
          no: String(i + 1),
          name: o.name ?? '-',
          email: o.email ?? '-',
          phone: o.phone ?? '-',
          identityNumber: o.identityNumber ?? '-',
          address: truncate(o.address),
          status: o.suspended ? 'DISUSPEND' : 'AKTIF',
          verifiedAt: o.verifiedAt
            ? new Date(o.verifiedAt).toLocaleDateString('id-ID')
            : '-',
        };
        cols.forEach((c) =>
          doc.text(val[c.key], c.x + 3, textY, {
            width: c.w - 4,
            lineBreak: false,
          }),
        );
        doc
          .moveTo(30, y + 22)
          .lineTo(pageWidth - 30, y + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc.y = y + 28;
      });

      doc.moveDown(2);
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Property Hub',
          30,
          doc.y,
          { align: 'center', width: pageWidth - 60 },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — LAPORAN DETAIL PROPERTY OWNER
  // =========================================================
  async generatePropertyOwnerDetailReport(data: {
    id: string;
    userId: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    identityNumber?: string | null;
    address?: string | null;
    experience?: string | null;
    verificationStatus?: string | null;
    verifiedAt?: Date | null;
    isVerifiedEmail?: boolean;
    suspended?: boolean;
    suspendedAt?: Date | null;
    suspendReason?: string | null;
    createdAt?: Date | null;
  }): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const margin = 50;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - margin * 2;
      const documentNumber = `PH-OWNER-${now.getFullYear()}${String(
        now.getMonth() + 1,
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      const formatDateTime = (d?: Date | string | null) => {
        if (!d) return '-';
        const x = new Date(d);
        return (
          x.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          x.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 150;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 150,
          logoY + 20,
          { width: 150, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('LAPORAN DETAIL PROPERTY OWNER', margin, doc.y, {
          width: contentWidth,
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          width: contentWidth,
          align: 'center',
        });

      doc.moveDown(1);

      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#2563eb');
        doc.text(title.toUpperCase(), margin, doc.y);
        const cy = doc.y + 2;
        doc
          .moveTo(margin, cy)
          .lineTo(pageWidth - margin, cy)
          .lineWidth(0.5)
          .strokeColor('#2563eb')
          .stroke();
        doc.fillColor('black');
        doc.y = cy + 8;
      };

      const drawRow = (label: string, value?: string | null) => {
        doc.font('Helvetica').fontSize(10).fillColor('black');
        const startY = doc.y;
        doc.text(label, margin + 5, startY, { width: 160 });
        doc.text(':', margin + 170, startY, { width: 10 });
        doc.text(value || '-', margin + 185, startY, {
          width: pageWidth - margin - 245,
          align: 'justify',
        });
        doc.moveDown(0.4);
      };

      drawSectionHeader('A. Informasi Akun');
      drawRow('ID Property Owner', data.id);
      drawRow('ID User', data.userId);
      drawRow('Nama Lengkap', data.name);
      drawRow('Alamat Email', data.email ?? '-');
      drawRow('Nomor Telepon', data.phone ?? '-');
      drawRow(
        'Status Verifikasi Email',
        data.isVerifiedEmail ? 'Terverifikasi' : 'Belum Terverifikasi',
      );

      drawSectionHeader('B. Data Property Owner');
      drawRow('Nomor Identitas (NIK)', data.identityNumber ?? '-');
      drawRow('Alamat', data.address ?? '-');
      drawRow('Pengalaman', data.experience ?? '-');
      drawRow('Status Verifikasi', data.verificationStatus ?? '-');
      drawRow('Tanggal Verifikasi', formatDateTime(data.verifiedAt));
      drawRow('Terdaftar Sejak', formatDateTime(data.createdAt));

      drawSectionHeader('C. Status Role Owner');
      drawRow('Status Saat Ini', data.suspended ? 'DISUSPEND' : 'AKTIF');
      if (data.suspended) {
        drawRow('Tanggal Disuspend', formatDateTime(data.suspendedAt));
        drawRow('Alasan Suspend', data.suspendReason ?? '-');
      }

      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10).fillColor('black');
      doc.text(
        'Dokumen ini dicetak secara otomatis melalui Sistem Property Hub. Seluruh data merepresentasikan kondisi pada saat dokumen diterbitkan dan dapat digunakan untuk kebutuhan administrasi maupun audit.',
        margin,
        doc.y,
        { align: 'justify', width: contentWidth },
      );

      // ===== FOOTER =====
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        const ob = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');
        doc.text(
          `Sistem Property Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );
        doc.page.margins.bottom = ob;
      }

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — RIWAYAT VERIFIKASI PROPERTY OWNER (SELURUH)
  // =========================================================
  async generatePropertyOwnerHistoryReport(
    data: any[],
    filters?: {
      status?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 4) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      const statusLabel = (s?: string) =>
        s === 'APPROVED' ? 'DISETUJUI' : s === 'REJECTED' ? 'DITOLAK' : s || '-';

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const margin = 30;
      const logoWidth = 70;
      const logoY = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 200;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 200,
          logoY + 20,
          { width: 200, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 25;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('RIWAYAT VERIFIKASI PROPERTY OWNER', 30, doc.y, {
          width: pageWidth - 60,
          align: 'center',
        });

      doc.moveDown(0.8);

      const periode =
        filters?.startDate || filters?.endDate
          ? `${filters?.startDate || '...'} s/d ${filters?.endDate || '...'}`
          : 'Semua';

      const boxY = doc.y;
      doc.rect(30, boxY, pageWidth - 60, 28).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(9);
      doc.text(
        `Status : ${filters?.status ? statusLabel(filters.status) : 'SEMUA'}`,
        45,
        boxY + 9,
      );
      doc.text(`Periode : ${periode}`, 230, boxY + 9);
      doc.text(`Pencarian : ${filters?.search || '-'}`, 470, boxY + 9);
      doc.text(`Total : ${data.length}`, pageWidth - 110, boxY + 9);
      doc.y = boxY + 45;

      const cols = [
        { key: 'no', label: 'No', x: 30, w: 25 },
        { key: 'name', label: 'Nama', x: 55, w: 105 },
        { key: 'email', label: 'Email', x: 160, w: 150 },
        { key: 'phone', label: 'No HP', x: 310, w: 80 },
        { key: 'identityNumber', label: 'NIK', x: 390, w: 95 },
        { key: 'status', label: 'Status', x: 485, w: 70 },
        { key: 'verifiedAt', label: 'Tgl Verifikasi', x: 555, w: 80 },
        { key: 'reason', label: 'Alasan Tolak', x: 635, w: 130 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.rect(30, y, pageWidth - 60, 22).fillAndStroke('#2563eb', '#2563eb');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) =>
          doc.text(c.label, c.x + 3, y + 7, { width: c.w - 4, lineBreak: false }),
        );
        doc.fillColor('black');
        doc.y = y + 26;
      };

      drawHeader();
      doc.font('Helvetica').fontSize(8);

      data.forEach((o, i) => {
        if (doc.y + 24 > doc.page.height - 50) {
          doc.addPage();
          doc.y = 40;
          drawHeader();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        const textY = y + 4;
        const val: Record<string, string> = {
          no: String(i + 1),
          name: o.name ?? '-',
          email: o.email ?? '-',
          phone: o.phone ?? '-',
          identityNumber: o.identityNumber ?? '-',
          status: statusLabel(o.verificationStatus),
          verifiedAt: o.verifiedAt
            ? new Date(o.verifiedAt).toLocaleDateString('id-ID')
            : '-',
          reason:
            o.verificationStatus === 'REJECTED'
              ? truncate(o.rejectionReason, 6)
              : '-',
        };
        cols.forEach((c) =>
          doc.text(val[c.key], c.x + 3, textY, {
            width: c.w - 4,
            lineBreak: false,
          }),
        );
        doc
          .moveTo(30, y + 22)
          .lineTo(pageWidth - 30, y + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc.y = y + 28;
      });

      doc.moveDown(2);
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Property Hub',
          30,
          doc.y,
          { align: 'center', width: pageWidth - 60 },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — RIWAYAT VERIFIKASI PROPERTY (SELURUH)
  // =========================================================
  async generatePropertyVerificationHistoryReport(
    data: any[],
    filters?: {
      status?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 4) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      const statusLabel = (s?: string) =>
        s === 'APPROVED' ? 'DISETUJUI' : s === 'REJECTED' ? 'DITOLAK' : s || '-';

      const rp = (v?: number | null) =>
        v === null || v === undefined
          ? '-'
          : new Intl.NumberFormat('id-ID', {
              style: 'currency',
              currency: 'IDR',
              maximumFractionDigits: 0,
            }).format(Number(v) || 0);

      // ===== HEADER =====
      doc.rect(0, 0, pageWidth, 70).fill('#0d9488');
      doc
        .fillColor('#ffffff')
        .font('Helvetica-Bold')
        .fontSize(20)
        .text('PROPERTY HUB', 30, 20, { align: 'left' });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text('Sistem Manajemen Property', 30, 45, { align: 'left' });
      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - 230,
          30,
          { width: 200, align: 'right' },
        );

      doc.fillColor('black');
      doc.y = 90;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('RIWAYAT VERIFIKASI PROPERTY', 30, doc.y, {
          width: pageWidth - 60,
          align: 'center',
        });

      doc.moveDown(0.8);

      const periode =
        filters?.startDate || filters?.endDate
          ? `${filters?.startDate || '...'} s/d ${filters?.endDate || '...'}`
          : 'Semua';

      const boxY = doc.y;
      doc.rect(30, boxY, pageWidth - 60, 28).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(9);
      doc.text(
        `Status : ${filters?.status ? statusLabel(filters.status) : 'SEMUA'}`,
        45,
        boxY + 9,
      );
      doc.text(`Periode : ${periode}`, 230, boxY + 9);
      doc.text(`Pencarian : ${filters?.search || '-'}`, 470, boxY + 9);
      doc.text(`Total : ${data.length}`, pageWidth - 110, boxY + 9);
      doc.y = boxY + 45;

      const cols = [
        { key: 'no', label: 'No', x: 30, w: 22 },
        { key: 'code', label: 'Kode', x: 52, w: 75 },
        { key: 'title', label: 'Judul', x: 127, w: 120 },
        { key: 'type', label: 'Tipe', x: 247, w: 70 },
        { key: 'price', label: 'Harga', x: 317, w: 85 },
        { key: 'owner', label: 'Owner', x: 402, w: 90 },
        { key: 'status', label: 'Status', x: 492, w: 65 },
        { key: 'decidedAt', label: 'Tgl Keputusan', x: 557, w: 78 },
        { key: 'reason', label: 'Alasan Tolak', x: 635, w: 130 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.rect(30, y, pageWidth - 60, 22).fillAndStroke('#0d9488', '#0d9488');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) =>
          doc.text(c.label, c.x + 3, y + 7, { width: c.w - 4, lineBreak: false }),
        );
        doc.fillColor('black');
        doc.y = y + 26;
      };

      drawHeader();
      doc.font('Helvetica').fontSize(8);

      data.forEach((a, i) => {
        if (doc.y + 24 > doc.page.height - 50) {
          doc.addPage();
          doc.y = 40;
          drawHeader();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        const textY = y + 4;
        const val: Record<string, string> = {
          no: String(i + 1),
          code: a.applicationCode ?? '-',
          title: truncate(a.title, 5),
          type: a.propertyType ?? '-',
          price: rp(a.rentalPrice),
          owner: a.ownerName ?? '-',
          status: statusLabel(a.status),
          decidedAt: a.decidedAt
            ? new Date(a.decidedAt).toLocaleDateString('id-ID')
            : '-',
          reason:
            a.status === 'REJECTED' ? truncate(a.rejectionReason, 6) : '-',
        };
        cols.forEach((c) =>
          doc.text(val[c.key], c.x + 3, textY, {
            width: c.w - 4,
            lineBreak: false,
          }),
        );
        doc
          .moveTo(30, y + 22)
          .lineTo(pageWidth - 30, y + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc.y = y + 28;
      });

      doc.moveDown(2);
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Property Hub',
          30,
          doc.y,
          { align: 'center', width: pageWidth - 60 },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — RIWAYAT PENGAJUAN HAPUS PROPERTY (SELURUH)
  // =========================================================
  async generatePropertyDeletionHistoryReport(
    data: any[],
    filters?: {
      status?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 5) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      const statusLabel = (s?: string) =>
        s === 'APPROVED' ? 'DISETUJUI' : s === 'REJECTED' ? 'DITOLAK' : s || '-';

      // ===== HEADER KOP SURAT =====
      const margin = 30;
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 20;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 200;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 200,
          logoY + 20,
          { width: 200, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 20;

      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .text('RIWAYAT PENGAJUAN HAPUS PROPERTY', 30, doc.y, {
          width: pageWidth - 60,
          align: 'center',
        });

      doc.moveDown(0.8);

      const periode =
        filters?.startDate || filters?.endDate
          ? `${filters?.startDate || '...'} s/d ${filters?.endDate || '...'}`
          : 'Semua';

      const boxY = doc.y;
      doc.rect(30, boxY, pageWidth - 60, 28).fillAndStroke('#F1F5F9', '#CBD5E1');
      doc.fillColor('black').font('Helvetica-Bold').fontSize(9);
      doc.text(
        `Status : ${filters?.status ? statusLabel(filters.status) : 'SEMUA'}`,
        45,
        boxY + 9,
      );
      doc.text(`Periode : ${periode}`, 230, boxY + 9);
      doc.text(`Pencarian : ${filters?.search || '-'}`, 470, boxY + 9);
      doc.text(`Total : ${data.length}`, pageWidth - 110, boxY + 9);
      doc.y = boxY + 45;

      const cols = [
        { key: 'no', label: 'No', x: 30, w: 25 },
        { key: 'property', label: 'Property', x: 55, w: 150 },
        { key: 'owner', label: 'Owner', x: 205, w: 110 },
        { key: 'email', label: 'Email', x: 315, w: 150 },
        { key: 'status', label: 'Status', x: 465, w: 70 },
        { key: 'processedAt', label: 'Tgl Keputusan', x: 535, w: 80 },
        { key: 'reason', label: 'Alasan Tolak', x: 615, w: 150 },
      ];

      const drawHeader = () => {
        const y = doc.y;
        doc.rect(30, y, pageWidth - 60, 22).fillAndStroke('#2563eb', '#2563eb');
        doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(8);
        cols.forEach((c) =>
          doc.text(c.label, c.x + 3, y + 7, { width: c.w - 4, lineBreak: false }),
        );
        doc.fillColor('black');
        doc.y = y + 26;
      };

      drawHeader();
      doc.font('Helvetica').fontSize(8);

      data.forEach((r, i) => {
        if (doc.y + 24 > doc.page.height - 50) {
          doc.addPage();
          doc.y = 40;
          drawHeader();
          doc.font('Helvetica').fontSize(8);
        }
        const y = doc.y;
        const textY = y + 4;
        const val: Record<string, string> = {
          no: String(i + 1),
          property: truncate(r.propertyName, 5),
          owner: r.ownerName ?? '-',
          email: r.email ?? '-',
          status: statusLabel(r.status),
          processedAt: r.processedAt
            ? new Date(r.processedAt).toLocaleDateString('id-ID')
            : '-',
          reason:
            r.status === 'REJECTED' ? truncate(r.rejectionReason, 6) : '-',
        };
        cols.forEach((c) =>
          doc.text(val[c.key], c.x + 3, textY, {
            width: c.w - 4,
            lineBreak: false,
          }),
        );
        doc
          .moveTo(30, y + 22)
          .lineTo(pageWidth - 30, y + 22)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc.y = y + 28;
      });

      doc.moveDown(2);
      doc
        .font('Helvetica-Oblique')
        .fontSize(8)
        .fillColor('#64748B')
        .text(
          'Dokumen ini dibuat secara otomatis oleh Sistem Property Hub',
          30,
          doc.y,
          { align: 'center', width: pageWidth - 60 },
        );

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — DETAIL SATU PENGAJUAN HAPUS PROPERTY
  // =========================================================
  async generatePropertyDeletionDetailReport(data: {
    propertyId?: string | null;
    propertyName: string;
    status: string;
    reason?: string | null;
    rejectionReason?: string | null;
    userId?: string | null;
    ownerName?: string | null;
    ownerEmail?: string | null;
    ownerPhone?: string | null;
    createdAt?: Date | null;
    processedAt?: Date | null;
  }): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const margin = 50;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - margin * 2;
      const documentNumber = `PH-DEL-${now.getFullYear()}${String(
        now.getMonth() + 1,
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      const statusLabel =
        data.status === 'APPROVED'
          ? 'DISETUJUI'
          : data.status === 'REJECTED'
            ? 'DITOLAK'
            : data.status;

      const formatDateTime = (d?: Date | string | null) => {
        if (!d) return '-';
        const x = new Date(d);
        return (
          x.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          x.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 150;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 150,
          logoY + 20,
          { width: 150, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('DETAIL PENGAJUAN HAPUS PROPERTY', margin, doc.y, {
          width: contentWidth,
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          width: contentWidth,
          align: 'center',
        });

      doc.moveDown(1);

      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#2563eb');
        doc.text(title.toUpperCase(), margin, doc.y);
        const cy = doc.y + 2;
        doc
          .moveTo(margin, cy)
          .lineTo(pageWidth - margin, cy)
          .lineWidth(0.5)
          .strokeColor('#2563eb')
          .stroke();
        doc.fillColor('black');
        doc.y = cy + 8;
      };

      const drawRow = (label: string, value?: string | null) => {
        doc.font('Helvetica').fontSize(10).fillColor('black');
        const startY = doc.y;
        doc.text(label, margin + 5, startY, { width: 160 });
        doc.text(':', margin + 170, startY, { width: 10 });
        doc.text(value || '-', margin + 185, startY, {
          width: pageWidth - margin - 245,
          align: 'justify',
        });
        doc.moveDown(0.4);
      };

      drawSectionHeader('A. Informasi Property');
      drawRow('ID Property', data.propertyId);
      drawRow('Nama Property', data.propertyName);
      drawRow('Status Pengajuan', statusLabel);

      drawSectionHeader('B. Informasi Owner');
      drawRow('ID User', data.userId);
      drawRow('Nama', data.ownerName ?? '-');
      drawRow('Email', data.ownerEmail ?? '-');
      drawRow('Telepon', data.ownerPhone ?? '-');

      drawSectionHeader('C. Alasan & Waktu');
      drawRow('Alasan Pengajuan', data.reason ?? '-');
      if (data.status === 'REJECTED') {
        drawRow('Alasan Penolakan', data.rejectionReason ?? '-');
      }
      drawRow('Tanggal Diajukan', formatDateTime(data.createdAt));
      drawRow('Tanggal Keputusan', formatDateTime(data.processedAt));

      if (data.status === 'APPROVED') {
        doc.moveDown(1);
        doc.font('Helvetica').fontSize(10).fillColor('#b91c1c');
        doc.text(
          'Catatan: property telah dihapus permanen dari sistem dan tidak dapat dipulihkan.',
          margin,
          doc.y,
          { align: 'justify', width: contentWidth },
        );
      }

      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10).fillColor('black');
      doc.text(
        'Demikian dokumen detail pengajuan hapus property ini dicetak secara otomatis melalui Sistem Property Hub. Seluruh data yang tersaji merepresentasikan kondisi faktual pada saat dokumen diterbitkan. Dokumen ini sah dan dapat dipergunakan untuk berbagai kebutuhan administrasi, pelaporan, maupun keperluan resmi lainnya sebagaimana mestinya.',
        margin,
        doc.y,
        { align: 'justify', width: contentWidth, lineGap: 4 },
      );

      // ===== FOOTER =====
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        const ob = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');
        doc.text(
          `Sistem Property Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );
        doc.page.margins.bottom = ob;
      }

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — LAPORAN DETAIL VERIFIKASI PROPERTY
  // =========================================================
  async generatePropertyVerificationDetailReport(data: any): Promise<Buffer> {
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    return new Promise<Buffer>((resolve) => {
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const margin = 50;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - margin * 2;
      const documentNumber = `PH-VERIF-${now.getFullYear()}${String(
        now.getMonth() + 1,
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

      const formatDateTime = (d?: Date | string | null) => {
        if (!d) return '-';
        const x = new Date(d);
        return (
          x.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric',
          }) +
          ' ' +
          x.toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
          }) +
          ' WIB'
        );
      };

      // ===== HEADER KOP SURAT =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 70;
      const logoY = 30;

      doc.image(logoPath, margin, logoY, {
        width: logoWidth,
      });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 150;
      const headerY = logoY + 10;

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#2563eb')
        .text('PROPERTY HUB', textStartX, headerY, {
          width: textWidth,
          align: 'left',
        });

      doc
        .font('Helvetica')
        .fontSize(11)
        .fillColor('#64748b')
        .text('Platform Manajemen Properti & Investasi Masa Depan', textStartX, doc.y + 2, {
          width: textWidth,
          align: 'left',
        });
        
      doc.text('propertyhub.co.id', textStartX, doc.y + 2, {
        width: textWidth,
        align: 'left',
      });

      doc
        .fontSize(9)
        .text(
          `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString(
            'id-ID',
            { hour: '2-digit', minute: '2-digit' },
          )}`,
          pageWidth - margin - 150,
          logoY + 20,
          { width: 150, align: 'right' },
        );

      const logoBottom = logoY + logoWidth;
      const textBottom = doc.y;
      const headerBottom = Math.max(logoBottom, textBottom);
      const lineY = headerBottom + 15;

      doc
        .moveTo(margin, lineY)
        .lineTo(pageWidth - margin, lineY)
        .lineWidth(2)
        .strokeColor('#334155')
        .stroke();

      doc
        .moveTo(margin, lineY + 4)
        .lineTo(pageWidth - margin, lineY + 4)
        .lineWidth(0.8)
        .stroke();

      doc.fillColor('black');
      doc.y = lineY + 30;

      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .text('LAPORAN DETAIL VERIFIKASI PROPERTY', margin, doc.y, {
          width: contentWidth,
          align: 'center',
          underline: true,
        });
      doc
        .font('Helvetica')
        .fontSize(10)
        .text(`Nomor Dokumen: ${documentNumber}`, margin, doc.y + 4, {
          width: contentWidth,
          align: 'center',
        });

      doc.moveDown(1);

      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.font('Helvetica-Bold').fontSize(11).fillColor('#2563eb');
        doc.text(title.toUpperCase(), margin, doc.y);
        const cy = doc.y + 2;
        doc
          .moveTo(margin, cy)
          .lineTo(pageWidth - margin, cy)
          .lineWidth(0.5)
          .strokeColor('#2563eb')
          .stroke();
        doc.fillColor('black');
        doc.y = cy + 8;
      };

      const drawRow = (label: string, value?: string | null) => {
        doc.font('Helvetica').fontSize(10).fillColor('black');
        const startY = doc.y;
        doc.text(label, margin + 5, startY, { width: 160 });
        doc.text(':', margin + 170, startY, { width: 10 });
        doc.text(value || '-', margin + 185, startY, {
          width: pageWidth - margin - 245,
          align: 'justify',
        });
        doc.moveDown(0.4);
      };

      drawSectionHeader('A. Informasi Pengajuan');
      drawRow('Kode Pengajuan', data.applicationCode);
      drawRow('Status', data.status === 'APPROVED' ? 'DISETUJUI' : data.status === 'REJECTED' ? 'DITOLAK' : 'PENDING');
      if (data.status === 'REJECTED') {
        drawRow('Alasan Penolakan', data.rejectionReason);
      }
      drawRow('Waktu Pengajuan', formatDateTime(data.submittedAt));
      drawRow('Waktu Keputusan', formatDateTime(data.approvedAt || data.rejectedAt));

      drawSectionHeader('B. Informasi Property');
      drawRow('ID Property', data.propertyId);
      drawRow('Judul Property', data.title);
      drawRow('Tipe Property', data.propertyType);
      
      const formatPrice = (v?: number | string | null) => {
        if (!v) return '-';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(v));
      };
      drawRow('Harga Sewa', formatPrice(data.rentalPrice));
      drawRow('Alamat Lengkap', data.address);
      drawRow('Koordinat (Lat, Lng)', `${data.latitude}, ${data.longitude}`);
      drawRow('Fasilitas', Array.isArray(data.facilities) ? data.facilities.join(', ') : '-');

      drawSectionHeader('C. Informasi Pemilik');
      drawRow('ID User', data.user?.id);
      drawRow('Nama Lengkap', data.user?.name);
      drawRow('Email', data.user?.email);
      drawRow('No HP', data.user?.phone);

      doc.moveDown(1.5);
      doc.font('Helvetica').fontSize(10).fillColor('black');
      doc.text(
        'Demikian dokumen detail verifikasi property ini dicetak secara otomatis melalui Sistem Property Hub. Seluruh data yang tersaji merepresentasikan kondisi faktual pada saat dokumen diterbitkan. Dokumen ini sah dan dapat dipergunakan untuk berbagai kebutuhan administrasi, audit, maupun keperluan resmi lainnya sebagaimana mestinya.',
        margin,
        doc.y,
        { align: 'justify', width: contentWidth, lineGap: 4 },
      );

      // ===== FOOTER =====
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        const ob = doc.page.margins.bottom;
        doc.page.margins.bottom = 0;
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#666666');
        doc.text(
          `Sistem Property Hub - Dicetak pada: ${formatDateTime(now)}`,
          margin,
          doc.page.height - 35,
          { align: 'left', lineBreak: false },
        );
        doc.page.margins.bottom = ob;
      }

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — DAFTAR PROPERTY ADMIN
  // =========================================================
  async generateAdminPropertiesReport(
    data: any[],
    filters?: {
      search?: string;
    },
  ): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 30,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const pageWidth = doc.page.width;

      const truncate = (text?: string, maxWords = 4) => {
        if (!text) return '-';
        const words = text.trim().split(/\s+/);
        return words.length <= maxWords
          ? text
          : `${words.slice(0, maxWords).join(' ')}...`;
      };

      // ===== HEADER =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const margin = 30;
      const logoWidth = 70;
      const logoY = 30;
      doc.image(logoPath, margin, logoY, { width: logoWidth });

      const textStartX = margin + logoWidth + 15;
      const textWidth = pageWidth - textStartX - margin - 200;
      const headerY = logoY + 10;
      doc.font('Helvetica-Bold').fontSize(22).fillColor('#2563eb').text('PROPERTY HUB', textStartX, headerY, { width: textWidth, align: 'left' });
      doc.font('Helvetica').fontSize(11).fillColor('#64748b').text('Platform Manajemen Properti & Investasi', textStartX, doc.y + 2, { width: textWidth, align: 'left' });
      
      doc.fontSize(9).text(
        `Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`,
        pageWidth - margin - 200, logoY + 20, { width: 200, align: 'right' }
      );

      const lineY = Math.max(logoY + logoWidth, doc.y) + 15;
      doc.moveTo(margin, lineY).lineTo(pageWidth - margin, lineY).lineWidth(2).strokeColor('#334155').stroke();

      // ===== TITLE =====
      let titleY = lineY + 20;
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#0f172a').text('LAPORAN DATA PROPERTY', margin, titleY, { align: 'center' });
      
      if (filters?.search) {
        doc.font('Helvetica').fontSize(10).fillColor('#64748b').text(`Pencarian: "${filters.search}"`, margin, doc.y + 2, { align: 'center' });
      }

      // ===== TABLE =====
      const tableTop = doc.y + 20;
      const rowHeight = 25;
      const cols = [
        { x: margin, w: 25, label: 'NO' },
        { x: margin + 25, w: 90, label: 'KODE' },
        { x: margin + 115, w: 180, label: 'NAMA PROPERTY' },
        { x: margin + 295, w: 150, label: 'PEMILIK (OWNER)' },
        { x: margin + 445, w: 160, label: 'LOKASI' },
        { x: margin + 605, w: 100, label: 'STATUS' },
        { x: margin + 705, w: 75, label: 'DIBUAT PADA' }
      ];

      doc.rect(margin, tableTop, pageWidth - margin * 2, rowHeight).fill('#f1f5f9');
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155');
      
      cols.forEach(c => {
        doc.text(c.label, c.x + 5, tableTop + 7, { width: c.w - 10, align: 'left' });
      });

      let currentY = tableTop + rowHeight;
      doc.font('Helvetica').fontSize(9).fillColor('#0f172a');

      data.forEach((p, i) => {
        if (currentY + rowHeight > doc.page.height - margin * 2) {
          doc.addPage();
          currentY = margin;
          doc.rect(margin, currentY, pageWidth - margin * 2, rowHeight).fill('#f1f5f9');
          doc.font('Helvetica-Bold').fontSize(9).fillColor('#334155');
          cols.forEach(c => doc.text(c.label, c.x + 5, currentY + 7, { width: c.w - 10, align: 'left' }));
          currentY += rowHeight;
          doc.font('Helvetica').fontSize(9).fillColor('#0f172a');
        }

        if (i % 2 !== 0) doc.rect(margin, currentY, pageWidth - margin * 2, rowHeight).fill('#f8fafc');
        else doc.rect(margin, currentY, pageWidth - margin * 2, rowHeight).fill('#ffffff');

        doc.fillColor('#0f172a');
        const d = (v: any) => v ? new Date(v).toLocaleDateString('id-ID') : '-';
        
        doc.text(String(i + 1), cols[0].x + 5, currentY + 7, { width: cols[0].w - 10, align: 'left' });
        doc.text(truncate(p.code, 2), cols[1].x + 5, currentY + 7, { width: cols[1].w - 10, align: 'left' });
        doc.text(truncate(p.title || p.displayName, 5), cols[2].x + 5, currentY + 7, { width: cols[2].w - 10, align: 'left' });
        doc.text(truncate(p.owner?.user?.name || '-', 4), cols[3].x + 5, currentY + 7, { width: cols[3].w - 10, align: 'left' });
        doc.text(truncate(p.location?.name || '-', 4), cols[4].x + 5, currentY + 7, { width: cols[4].w - 10, align: 'left' });
        
        const status = p.isActive ? 'AKTIF' : 'TIDAK AKTIF';
        doc.fillColor(p.isActive ? '#16a34a' : '#dc2626').text(status, cols[5].x + 5, currentY + 7, { width: cols[5].w - 10, align: 'left' });
        
        doc.fillColor('#0f172a').text(d(p.created_at), cols[6].x + 5, currentY + 7, { width: cols[6].w - 10, align: 'left' });

        currentY += rowHeight;
      });

      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#64748b').text(`Dicetak pada: ${now.toLocaleDateString('id-ID')}`, margin, doc.page.height - 30, { align: 'left' });
        doc.text(`Halaman ${i + 1} dari ${pages.count}`, margin, doc.page.height - 30, { align: 'right' });
      }

      doc.end();
    });
  }

  // =========================================================
  // PROPERTY HUB — DETAIL PROPERTY ADMIN
  // =========================================================
  async generateAdminPropertyDetailReport(data: any): Promise<Buffer> {
    return new Promise((resolve) => {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
      });

      const buffers: Buffer[] = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => resolve(Buffer.concat(buffers)));

      const now = new Date();
      const margin = 50;
      const pageWidth = doc.page.width;
      const contentWidth = pageWidth - margin * 2;

      // ===== HEADER =====
      const logoPath = require('path').join(process.cwd(), 'assets/logo_property.png');
      const logoWidth = 60;
      doc.image(logoPath, margin, 40, { width: logoWidth });

      doc.font('Helvetica-Bold').fontSize(18).fillColor('#2563eb').text('PROPERTY HUB', margin + logoWidth + 15, 45);
      doc.font('Helvetica').fontSize(10).fillColor('#64748b').text('Detail Informasi Properti (Admin)', margin + logoWidth + 15, doc.y + 2);
      
      doc.moveTo(margin, 110).lineTo(pageWidth - margin, 110).lineWidth(1.5).strokeColor('#e2e8f0').stroke();

      // ===== TITLE =====
      doc.font('Helvetica-Bold').fontSize(14).fillColor('#0f172a').text('DATA DETAIL PROPERTI', margin, 135, { align: 'center' });
      doc.font('Helvetica').fontSize(10).fillColor('#64748b').text(`Kode: ${data.code || '-'}`, margin, doc.y + 5, { align: 'center' });

      doc.moveDown(2);

      const drawSectionHeader = (title: string) => {
        doc.moveDown(1);
        doc.rect(margin, doc.y, contentWidth, 20).fill('#f1f5f9');
        doc.font('Helvetica-Bold').fontSize(10).fillColor('#1e293b').text(title, margin + 8, doc.y - 14);
        doc.moveDown(1);
      };

      const drawRow = (label: string, value: any) => {
        const y = doc.y;
        if (y > doc.page.height - margin * 2) {
          doc.addPage();
        }
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#64748b').text(label, margin, doc.y, { width: 140 });
        doc.font('Helvetica').fontSize(9).fillColor('#0f172a').text(value || '-', margin + 150, y, { width: contentWidth - 150 });
        doc.moveDown(0.8);
      };

      const formatPrice = (v?: any) => {
        if (!v) return '-';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(Number(v));
      };
      const d = (v: any) => v ? new Date(v).toLocaleDateString('id-ID') : '-';

      drawSectionHeader('A. Informasi Utama Properti');
      drawRow('Nama / Judul', data.title || data.displayName);
      drawRow('Tipe / Kategori', data.propertyType || '-');
      drawRow('Status', data.isActive ? 'AKTIF' : 'TIDAK AKTIF');
      drawRow('Dibuat Pada', d(data.created_at));

      drawSectionHeader('B. Lokasi & Area');
      drawRow('Nama Lokasi', data.location?.name || '-');
      drawRow('Nama Zona', data.zone?.name || '-');
      drawRow('Alamat Lengkap', data.address || '-');
      drawRow('Koordinat', `${data.latitude || '-'}, ${data.longitude || '-'}`);
      
      drawSectionHeader('C. Kapasitas & Finansial');
      drawRow('Luas Bangunan (m2)', data.buildingArea || '-');
      drawRow('Luas Tanah (m2)', data.surfaceArea || '-');
      drawRow('Kapasitas Orang', data.capacity || '-');
      drawRow('Harga Sewa per Bulan', formatPrice(data.rentalPrice));
      drawRow('Minimal Sewa', data.minimumRent ? `${data.minimumRent} Bulan` : '-');

      drawSectionHeader('D. Detail Pemilik (Owner)');
      drawRow('Nama Owner', data.owner?.user?.name || '-');
      drawRow('Email', data.owner?.user?.email || '-');
      drawRow('No HP', data.owner?.phone || '-');
      drawRow('NIK', data.owner?.identityNumber || '-');

      // ===== FOOTER =====
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);
        doc.font('Helvetica-Oblique').fontSize(8).fillColor('#94a3b8').text(`Sistem Property Hub - Dicetak: ${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID')}`, margin, doc.page.height - 35, { align: 'left' });
      }

      doc.end();
    });
  }
}
