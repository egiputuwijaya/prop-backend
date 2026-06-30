import 'dotenv/config';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { PropertyUser } from '../../modules/property/auth/entities/property-user.entity';
import { PropertyRoleEnum } from '../../common/enums/property/role.enum';

// =====================================================
// SEEDER ADMIN — PROPERTY HUB (database property_hub_db)
// =====================================================
const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.PROPERTY_DB_HOST,
  port: Number(process.env.PROPERTY_DB_PORT),
  username: process.env.PROPERTY_DB_USERNAME,
  password: process.env.PROPERTY_DB_PASSWORD,
  database: process.env.PROPERTY_DB_NAME,

  entities: [
    process.env.NODE_ENV === 'production'
      ? 'dist/modules/property/**/*.entity.js'
      : 'src/modules/property/**/*.entity.ts',
    process.env.NODE_ENV === 'production'
      ? 'dist/common/**/*.entity.js'
      : 'src/common/**/*.entity.ts',
  ],

  synchronize: false,
  logging: true,
});

async function seedAdmin() {
  await dataSource.initialize();

  const userRepo = dataSource.getRepository(PropertyUser);

  const ADMIN_EMAIL = 'admin@property.com';

  const adminExists = await userRepo.findOneBy({ email: ADMIN_EMAIL });

  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin123@KAMI', 10);

    const adminUser = userRepo.create({
      name: 'Admin Property',
      email: ADMIN_EMAIL,
      password: hashedPassword,
      phone: '083212349083',
      roles: [PropertyRoleEnum.ADMIN],
      isVerified: true,
    });

    await userRepo.save(adminUser);

    console.log('✅ Property admin user created.');
    console.log(`   Email    : ${ADMIN_EMAIL}`);
    console.log('   Password : admin123@KAMI');
  } else {
    console.log('ℹ️ Property admin already exists.');
  }

  await dataSource.destroy();
}

seedAdmin().catch((err) => {
  console.error(err);
  process.exit(1);
});
