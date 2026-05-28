import { createHash } from 'crypto';

import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import Redis from 'ioredis';
import { inflate } from 'pako';
import { Strategy, ExtractJwt } from 'passport-jwt';

import {
  IAuthPayload,
  ICompressedPayload,
  IJwtPayloadAdmin,
} from '../dto/admin.auth.dto';

@Injectable()
export class JwtStrategyAdmin extends PassportStrategy(Strategy, 'jwt-admin') {
  constructor(
    private configService: ConfigService,
    @Inject('IOREDIS_CLIENT')
    private readonly redisClient: Redis,
  ) {
    super({
      secretOrKey: configService.getOrThrow('ADMIN_JWT_SECRET'),
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    payload: ICompressedPayload,
  ): Promise<IAuthPayload> {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(req);
    if (!token) {
      throw new UnauthorizedException('Unauthorized Access');
    }
    let decompressedPayload: IJwtPayloadAdmin;
    try {
      const compressed: Buffer = Buffer.from(payload.data, 'base64');
      const json: string = inflate(compressed, { to: 'string' });
      decompressedPayload = JSON.parse(json) as IJwtPayloadAdmin;
    } catch (err: unknown) {
      throw new UnauthorizedException(
        err instanceof Error ? err.message : 'Invalid compressed payload',
      );
    }
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const redisTokenKey = `admin:${decompressedPayload.id}:token:${decompressedPayload?.role?.id ?? token}`;
    const existingLoginToken = await this.redisClient.get(redisTokenKey);

    if (!existingLoginToken) {
      throw new UnauthorizedException('Unauthorized Access');
    }
    if (!decompressedPayload.isSuperAdmin) {
      if (tokenHash !== existingLoginToken) {
        throw new HttpException(
          'Session Expired, Please login again',
          HttpStatus.UNAUTHORIZED,
        );
      }
    }

    return {
      id: decompressedPayload.id,
      role: decompressedPayload.role || null,
      roleId: decompressedPayload.roleId,
      isSuperAdmin: decompressedPayload.isSuperAdmin,
      token,
    };
  }
}
