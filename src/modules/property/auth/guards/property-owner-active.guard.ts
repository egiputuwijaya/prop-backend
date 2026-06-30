import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

/**
 * Menolak akses fitur owner jika role property owner sedang disuspend admin.
 * Mengandalkan `req.user.ownerSuspendedAt` dari PropertyJwtAuthGuard.
 */
@Injectable()
export class PropertyOwnerActiveGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    if (req.user?.ownerSuspendedAt) {
      throw new ForbiddenException(
        'Akun Property Owner Anda sedang disuspend oleh admin',
      );
    }
    return true;
  }
}
