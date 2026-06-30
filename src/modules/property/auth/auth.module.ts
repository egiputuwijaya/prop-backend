import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';

import { PropertyUser } from './entities/property-user.entity';

import { AuthController } from './controllers/auth.controller';
import { AuthService } from './services/auth.service';

import { JwtStrategy } from './strategies/jwt.strategy';
import { RefreshStrategy } from './strategies/refresh.strategy';

import { CommonModule } from 'src/common/common.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    TypeOrmModule.forFeature([PropertyUser], 'property'),

    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: '15m',
      },
    }),

    CommonModule,
  ],

  controllers: [AuthController],

  providers: [AuthService, JwtStrategy, RefreshStrategy],

  exports: [AuthService],
})
export class AuthModule {}
