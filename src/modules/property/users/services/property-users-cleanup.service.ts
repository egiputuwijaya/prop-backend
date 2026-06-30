import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';

import { PropertyUser } from '../../auth/entities/property-user.entity';

@Injectable()
export class PropertyUsersCleanupService {
  constructor(
    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,
  ) {}

  // Setiap hari pukul 02.00 — hapus permanen akun yang
  // sudah di-soft-delete lebih dari 30 hari.
  @Cron('0 2 * * *')
  async handleCleanup() {
    const date = new Date();
    date.setDate(date.getDate() - 30);

    const usersToDelete = await this.userRepo.find({
      withDeleted: true,
      where: {
        deletedAt: LessThan(date),
      },
    });

    if (usersToDelete.length === 0) return;

    console.log(
      `[PROPERTY CLEANUP] Menghapus permanen ${usersToDelete.length} akun`,
    );

    await this.userRepo.remove(usersToDelete);
  }
}
