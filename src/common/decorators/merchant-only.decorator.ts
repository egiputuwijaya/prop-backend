import { applyDecorators, UseGuards } from '@nestjs/common';

import { Roles } from './roles.decorator';

import { RoleEnum } from '../enums/merchant/role.enum';

import { MerchantJwtAuthGuard } from 'src/modules/merchant/auth/guards/merchant-jwt.guard';
import { RolesGuard } from '../guards/roles.guard';
import { MerchantActiveGuard } from '../guards/merchant-active.guard';

export function MerchantOnly() {
  return applyDecorators(
    Roles(RoleEnum.MERCHANT),
    UseGuards(MerchantJwtAuthGuard, RolesGuard, MerchantActiveGuard),
  );
}
