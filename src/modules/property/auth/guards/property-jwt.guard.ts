import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class PropertyJwtAuthGuard extends AuthGuard('property-jwt') {}
