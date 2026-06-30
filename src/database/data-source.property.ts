import 'dotenv/config';
import { DataSource } from 'typeorm';

// Migration CLI data source for the PROPERTY HUB database (connection name: "property").
// Scoped to property + shared entities only, kept separate from the merchant database.
export default new DataSource({
  type: 'postgres',

  host: process.env.PROPERTY_DB_HOST,
  port: Number(process.env.PROPERTY_DB_PORT),
  username: process.env.PROPERTY_DB_USERNAME,
  password: process.env.PROPERTY_DB_PASSWORD,
  database: process.env.PROPERTY_DB_NAME,

  entities: [
    'src/modules/property/**/*.entity.ts',
    'src/common/**/*.entity.ts',
  ],
  migrations: ['src/database/migrations/property/*.ts'],

  synchronize: false,
});
