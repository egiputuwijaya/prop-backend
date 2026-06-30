// import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
// import { Reflector } from '@nestjs/core';
// import { RoleEnum } from '../enums/role.enum';

// @Injectable()
// export class RolesGuard implements CanActivate {
//   constructor(private reflector: Reflector) {}

//   canActivate(context: ExecutionContext): boolean {
//     const requiredRoles = this.reflector.getAllAndOverride<RoleEnum[]>(
//       'roles',
//       [context.getHandler(), context.getClass()],
//     );

//     if (!requiredRoles) return true;

//     const request = context.switchToHttp().getRequest();
//     const user = request.user;

//     if (!user || !user.roles) return false;

//     return requiredRoles.some((role) => user.roles.includes(role));
//   }
// }

import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleEnum } from '../enums/merchant/role.enum';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<RoleEnum[]>(
      'roles',
      [context.getHandler(), context.getClass()],
    );

    console.log('[ROLES GUARD] REQUIRED ROLES:', requiredRoles);

    if (!requiredRoles) return true;

    const request = context.switchToHttp().getRequest();

    const user = request.user;

    console.log('[ROLES GUARD] USER:', user);

    console.log('[ROLES GUARD] USER ROLES:', user?.roles);

    if (!user || !user.roles) {
      console.log('[ROLES GUARD] USER ATAU ROLES TIDAK ADA');

      return false;
    }

    const result = requiredRoles.some((role) => user.roles.includes(role));

    console.log('[ROLES GUARD] RESULT:', result);

    return result;
  }
}
