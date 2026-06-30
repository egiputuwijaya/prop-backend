import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { Request } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PropertyUser } from '../entities/property-user.entity';

type JwtPayload = {
  sub: string;
  email: string;
  roles: string[];
};

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'property-jwt') {
  constructor(
    @InjectRepository(PropertyUser, 'property')
    private readonly userRepo: Repository<PropertyUser>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (req: Request) => req?.cookies?.access_token ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      secretOrKey: process.env.JWT_SECRET!,
      ignoreExpiration: false,
    });
  }

  async validate(payload: JwtPayload) {
    console.log('PROPERTY JWT STRATEGY');

    const user = await this.userRepo.findOne({
      where: { id: payload.sub },
    });

    console.log('FOUND USER:', user);

    if (!user) {
      throw new UnauthorizedException('User tidak ditemukan');
    }

    // TAMBAHAN PENTING (SOFT DELETE CHECK)
    if (user.deletedAt) {
      throw new UnauthorizedException('Akun sudah dihapus');
    }

    // BLOCK CHECK (SUDAH ADA)
    if (user.isBlocked) {
      throw new UnauthorizedException('Akun diblokir');
    }

    return {
      id: user.id,
      email: user.email,
      roles: user.roles ?? [],
      ownerSuspendedAt: user.ownerSuspendedAt ?? null,
    };
  }
}
