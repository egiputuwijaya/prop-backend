import { SetMetadata } from '@nestjs/common';
import { PropertyRoleEnum } from 'src/common/enums/property/role.enum';

export const PROPERTY_ROLES_KEY = 'property_roles';

export const PropertyRoles = (...roles: PropertyRoleEnum[]) =>
  SetMetadata(PROPERTY_ROLES_KEY, roles);
