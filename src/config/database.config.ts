// import { TypeOrmModuleOptions } from '@nestjs/typeorm';
// import * as dotenv from 'dotenv';
// dotenv.config();

// export const databaseConfig: TypeOrmModuleOptions = {
//   type: 'postgres',
//   host: process.env.DB_HOST,
//   port: Number(process.env.DB_PORT),
//   username: process.env.DB_USERNAME,
//   password: process.env.DB_PASSWORD,
//   database: process.env.DB_NAME,
//   autoLoadEntities: true,
//   synchronize: true,
//   logging: true,
// };
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import * as dotenv from 'dotenv';

dotenv.config();

export const merchantDatabaseConfig: TypeOrmModuleOptions = {
  // Default (unnamed) connection — Merchant Hub.
  // Reads the DB_* vars (the "MERCHANT DATABASE" block in .env),
  // with optional MERCHANT_DB_* overrides for explicit multi-platform setups.
  type: 'postgres',

  host: process.env.MERCHANT_DB_HOST ?? process.env.DB_HOST,
  port: Number(process.env.MERCHANT_DB_PORT ?? process.env.DB_PORT),

  username: process.env.MERCHANT_DB_USERNAME ?? process.env.DB_USERNAME,
  password: process.env.MERCHANT_DB_PASSWORD ?? process.env.DB_PASSWORD,

  database: process.env.MERCHANT_DB_NAME ?? process.env.DB_NAME,

  autoLoadEntities: true,

  synchronize: true,

  logging: true,
};


export const propertyDatabaseConfig: TypeOrmModuleOptions = {
  name: 'property',

  type: 'postgres',

  host: process.env.PROPERTY_DB_HOST,
  port: Number(process.env.PROPERTY_DB_PORT),

  username: process.env.PROPERTY_DB_USERNAME,
  password: process.env.PROPERTY_DB_PASSWORD,

  database: process.env.PROPERTY_DB_NAME,

  autoLoadEntities: true,

  synchronize: true,

  logging: true,
};

