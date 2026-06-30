import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../modules/merchant/auth/entities/user.entity';
import { RoleEnum } from '../../common/enums/merchant/role.enum';

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  entities: [
    process.env.NODE_ENV === 'production'
      ? 'dist/**/*.entity.js'
      : 'src/**/*.entity.ts',
  ],

  synchronize: false,
  logging: true,
});

async function seedAdmin() {
  await dataSource.initialize();

  const userRepo = dataSource.getRepository(User);

  const adminExists = await userRepo.findOneBy({
    email: 'admin@example.com',
  });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin123@KAMI', 10);

    const adminUser = userRepo.create({
      name: 'Admin',
      email: 'admin@example.com',
      password: hashedPassword,
      phone: '083212349083',
      roles: [RoleEnum.ADMIN],
      isVerified: true,
    });

    await userRepo.save(adminUser);

    console.log('✅ Admin user created.');
  } else {
    console.log('ℹ️ Admin already exists.');
  }

  await dataSource.destroy();
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
