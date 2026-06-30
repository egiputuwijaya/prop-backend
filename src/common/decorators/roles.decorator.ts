// src/common/decorators/roles.decorator.ts
import { SetMetadata } from '@nestjs/common';
import { RoleEnum } from '../enums/merchant/role.enum';

export const Roles = (...roles: RoleEnum[]) => SetMetadata('roles', roles);
