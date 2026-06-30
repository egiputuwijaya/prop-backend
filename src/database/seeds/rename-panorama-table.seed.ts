import 'dotenv/config';
import { DataSource } from 'typeorm';

/**
 * Seed: rename tabel `kiosk_panoramas` -> `kiosk_pannellums`
 *
 * Idempotent: aman dijalankan berkali-kali. Hanya rename kalau tabel lama
 * masih ada dan tabel baru belum ada.
 *
 * Jalankan SEBELUM start server (pertama kali setelah update kode), agar
 * TypeORM `synchronize: true` tidak membuat tabel baru kosong dan meninggalkan
 * data lama di tabel `kiosk_panoramas`.
 *
 * Contoh:
 *   npx ts-node src/database/seeds/rename-panorama-table.seed.ts
 */

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  synchronize: false,
  logging: true,
});

async function renamePanoramaTable() {
  await dataSource.initialize();

  const queryRunner = dataSource.createQueryRunner();
  try {
    const oldExists = await queryRunner.hasTable('kiosk_panoramas');
    const newExists = await queryRunner.hasTable('kiosk_pannellums');

    if (!oldExists && newExists) {
      console.log('ℹ️ Tabel sudah dalam nama baru "kiosk_pannellums". Skip.');
      return;
    }

    if (!oldExists && !newExists) {
      console.log('ℹ️ Tabel "kiosk_panoramas" tidak ada. Skip (akan dibuat oleh synchronize).');
      return;
    }

    if (oldExists && newExists) {
      console.warn(
        '⚠️ Kedua tabel "kiosk_panoramas" dan "kiosk_pannellums" ada. Manual review diperlukan; tidak melakukan rename otomatis.',
      );
      return;
    }

    // oldExists && !newExists -> aman untuk rename
    await queryRunner.startTransaction();
    try {
      await queryRunner.query(
        'ALTER TABLE "kiosk_panoramas" RENAME TO "kiosk_pannellums"',
      );

      // Rename enum type (jika ada)
      await queryRunner.query(`
        DO $$
        BEGIN
          IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'kiosk_panoramas_uploadedby_enum') THEN
            ALTER TYPE "kiosk_panoramas_uploadedby_enum"
              RENAME TO "kiosk_pannellums_uploadedby_enum";
          END IF;
        END$$;
      `);

      await queryRunner.commitTransaction();
      console.log('✅ Tabel "kiosk_panoramas" berhasil di-rename ke "kiosk_pannellums".');
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    }
  } finally {
    await queryRunner.release();
    await dataSource.destroy();
  }
}

renamePanoramaTable().catch((err) => {
  console.error('❌ Rename gagal:', err);
  process.exit(1);
});
