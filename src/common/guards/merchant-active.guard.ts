import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { MerchantProfile } from 'src/modules/merchant/merchants/entities/merchant-profile.entity';

import { MerchantAccessStatusEnum } from '../enums/merchant/merchant-access-status.enum';

@Injectable()
export class MerchantActiveGuard implements CanActivate {
  constructor(
    @InjectRepository(MerchantProfile)
    private readonly merchantProfileRepo: Repository<MerchantProfile>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    console.log('\n==============================');
    console.log('[MERCHANT ACTIVE GUARD] MASUK');

    const request = context.switchToHttp().getRequest();

    const user = request.user;

    console.log('[MERCHANT ACTIVE GUARD] USER:', user);

    if (!user) {
      console.log('[MERCHANT ACTIVE GUARD] USER TIDAK DITEMUKAN');

      throw new ForbiddenException('User tidak ditemukan');
    }

    const merchantProfile = await this.merchantProfileRepo.findOne({
      where: {
        userId: user.id,
      },
    });

    console.log('[MERCHANT ACTIVE GUARD] PROFILE:', merchantProfile);

    if (!merchantProfile) {
      console.log('[MERCHANT ACTIVE GUARD] PROFILE TIDAK DITEMUKAN');

      throw new ForbiddenException('Merchant profile tidak ditemukan');
    }

    console.log(
      '[MERCHANT ACTIVE GUARD] ACCESS STATUS:',
      merchantProfile.accessStatus,
    );

    console.log(
      '[MERCHANT ACTIVE GUARD] SUSPEND REASON:',
      merchantProfile.suspendReason,
    );

    if (merchantProfile.accessStatus === MerchantAccessStatusEnum.SUSPENDED) {
      console.log('[MERCHANT ACTIVE GUARD] MERCHANT SUSPENDED');

      throw new ForbiddenException({
        message: 'Akun merchant sedang disuspend',
        reason: merchantProfile.suspendReason ?? 'Suspend oleh administrator',
      });
    }

    console.log('[MERCHANT ACTIVE GUARD] LOLOS');

    console.log('==============================\n');

    return true;
  }
}
