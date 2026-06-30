import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AdminUsersController } from './controllers/admin-users.controller';
import { AdminUsersService } from './services/admin.users.service';

import { User } from '../auth/entities/user.entity';
import { CommonModule } from 'src/common/common.module';
import { UsersCleanupService } from './services/users-cleanup.service';

@Module({
  imports: [TypeOrmModule.forFeature([User]), CommonModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService, UsersCleanupService],
})
export class UsersModule {}
