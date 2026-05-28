import { Module } from '@nestjs/common';

import { RolePermissionModule } from './role-permission/role-permission.module';
import { AppService } from './app.service';
import { AppController } from './app.controller';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { RedisModule } from './redis/redis-base.module';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from 'apps/user/src/prisma/prisma.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, expandVariables: true }),
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 sec
        limit: 10,
      },
      {
        name: 'medium',
        ttl: 1000 * 10, // 10 sec
        limit: 50,
      },
      {
        name: 'long',
        ttl: 1000 * 60, // 1 min
        limit: 100,
      },
    ]),
    RedisModule,
    PrismaModule,
    RolePermissionModule,
    AdminModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    }
  ],
})
export class AppModule { }
