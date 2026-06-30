import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { User } from 'src/modules/merchant/auth/entities/user.entity';

@Injectable()
export class UsersCleanupService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  @Cron('0 2 * * *')
  async handleCleanup() {
    const date = new Date();

    // 30 hari yang lalu
    date.setDate(date.getDate() - 30);

    const usersToDelete = await this.userRepo.find({
      where: {
        deletedAt: LessThan(date),
      },
    });

    if (usersToDelete.length === 0) return;

    console.log(`Deleting ${usersToDelete.length} users permanently`);

    await this.userRepo.remove(usersToDelete);
  }
}
