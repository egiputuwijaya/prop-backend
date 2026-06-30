import 'dotenv/config';
import { DataSource } from 'typeorm';

// Migration CLI data source for the MERCHANT HUB database (default connection).
// Scoped to merchant + shared entities only so property tables never leak in.
export default new DataSource({
  type: 'postgres',

  host: process.env.MERCHANT_DB_HOST ?? process.env.DB_HOST,
  port: Number(process.env.MERCHANT_DB_PORT ?? process.env.DB_PORT),
  username: process.env.MERCHANT_DB_USERNAME ?? process.env.DB_USERNAME,
  password: process.env.MERCHANT_DB_PASSWORD ?? process.env.DB_PASSWORD,
  database: process.env.MERCHANT_DB_NAME ?? process.env.DB_NAME,

  entities: [
    'src/modules/merchant/**/*.entity.ts',
    'src/common/**/*.entity.ts',
  ],
  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,
});
