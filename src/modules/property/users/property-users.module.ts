import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminPropertyUsersController } from './controllers/admin-property-users.controller';
import { AdminPropertyUsersService } from './services/admin-property-users.service';
import { PropertyUsersCleanupService } from './services/property-users-cleanup.service';

import { PropertyUser } from '../auth/entities/property-user.entity';
import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PropertyUser], 'property'),
    CommonModule,
  ],
  controllers: [AdminPropertyUsersController],
  providers: [AdminPropertyUsersService, PropertyUsersCleanupService],
})
export class PropertyUsersModule {}
