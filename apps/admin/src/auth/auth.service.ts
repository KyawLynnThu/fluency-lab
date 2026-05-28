import { createHash } from 'crypto';

import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import Redis from 'ioredis';
import { deflate } from 'pako';

import {
  AdminAuthDto,
  IAdminLoginResponse,
  ICompressedPayload,
  IFormattedPermissions,
  IJwtPayloadAdmin,
} from './dto/admin.auth.dto';
import { PrismaService } from '@app/prisma/prisma';
import { ErrorResponse } from '../lib/helpers/error-response';
import { PrismaClient } from '@app/prisma/generated/client';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private prismaClient: PrismaClient;
  constructor(
    @Inject('IOREDIS_CLIENT')
    private readonly redisClient: Redis,
    private prisma: PrismaService,
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {
    this.prismaClient = this.prisma.getClient();
  }
  private compressPayload(payload: IJwtPayloadAdmin): ICompressedPayload {
    try {
      const str = JSON.stringify(payload);
      const compressed = deflate(str);
      return { data: Buffer.from(compressed).toString('base64') };
    } catch (error: unknown) {
      ErrorResponse(error)
    }
  }

  private async generateAndSaveAccessToken(admin: IAdminLoginResponse) {
    const { id, loginId, roleId, avatar, isSuperAdmin } = admin;
    const payload: IJwtPayloadAdmin = {
      loginId,
      id: id,
      roleId: roleId,
      avatar,
      role: admin.role
        ? ({
          id: roleId,
          name: admin.role.name,
          key: admin.role.key,
          permissions: admin.role.permissions,
        } as IFormattedPermissions)
        : null,
      isSuperAdmin,
    };

    const compressedPayload: ICompressedPayload = this.compressPayload(payload);

    const access_token: string = this.jwtService.sign(compressedPayload, {
      secret: this.configService.get('ADMIN_JWT_SECRET'),
      expiresIn: '7d',
    });

    const tokenHash = createHash('sha256').update(access_token).digest('hex');
    const redisTokenKey = `admin:${id}:token:${roleId ?? access_token}`;
    const existingLoginToken = await this.redisClient.keys(redisTokenKey);

    if (existingLoginToken.length > 0) {
      await this.redisClient.del(existingLoginToken);
    }

    await this.redisClient.set(
      redisTokenKey,
      tokenHash,
      'EX',
      60 * 60 * 24 * 6,
    );
    return { data: { ...admin, access_token } };
  }

  async adminLogin(adminLoginDto: AdminAuthDto) {
    try {
      const existingAdmin = await this.prismaClient.admins.findFirst({
        where: {
          loginId: adminLoginDto.login_id,
        },
        include: {
          role: {
            select: {
              id: true,
              name: true,
              key: true,
              status: true,
              rolePermissions: {
                select: { permission: { select: { key: true } } },
              },
            },
          },
        },
      });

      if (!existingAdmin) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      const passwordIsValid = bcrypt.compareSync(
        adminLoginDto.password,
        existingAdmin.password,
      );
      if (!passwordIsValid) {
        throw new HttpException('Wrong Password', HttpStatus.UNAUTHORIZED);
      }
      if (!existingAdmin.status) {
        throw new HttpException(
          `Your account is inactive. Please contact the super admin.`,
          HttpStatus.UNAUTHORIZED,
        );
      }

      if (
        existingAdmin?.role &&
        !existingAdmin.role.status
      ) {
        throw new HttpException(
          `Your account role is inactive. Please contact the super admin.`,
          HttpStatus.UNAUTHORIZED,
        );
      }
      const { password: _passwordHash, ...adminWithoutSensitiveFields } =
        existingAdmin;

      const formattedPermissions: IFormattedPermissions | null =
        adminWithoutSensitiveFields.role
          ? {
            id: adminWithoutSensitiveFields.role.id,
            name: adminWithoutSensitiveFields.role.name,
            key: adminWithoutSensitiveFields.role.key,
            status: adminWithoutSensitiveFields.role.status,
            permissions: adminWithoutSensitiveFields.role.status
              ? adminWithoutSensitiveFields.role.rolePermissions.map(
                (rolePermission) => rolePermission.permission.key,
              )
              : [],
          }
          : null;
      const transformedAdmin: IAdminLoginResponse = {
        id: adminWithoutSensitiveFields.id,
        loginId: adminWithoutSensitiveFields.loginId,
        avatar: adminWithoutSensitiveFields.avatar,
        name: adminWithoutSensitiveFields.name,
        status: adminWithoutSensitiveFields.status,
        role: formattedPermissions,
        roleId: adminWithoutSensitiveFields.roleId || null,
        isSuperAdmin: adminWithoutSensitiveFields.isSuperAdmin,
      };

      return this.generateAndSaveAccessToken(transformedAdmin);
    } catch (error) {
      ErrorResponse(error)
    }
  }

  async adminLogout(id: string, role_id: string | null, token: string) {
    try {
      const redisTokenKey = `admin:${id}:token:${role_id ?? token}`;
      const existingLoginToken = await this.redisClient.get(redisTokenKey);
      if (!existingLoginToken) {
        throw new HttpException('Already Logged Out', HttpStatus.BAD_REQUEST);
      }
      await this.redisClient.del(redisTokenKey);
      return { message: 'Logout successful' };
    } catch (error) {
      ErrorResponse(error)
    }
  }

  async adminProfile(id: string) {
    try {
      const data = await this.prismaClient.admins.findFirst({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          loginId: true,
          password: true,
          createdAt: true,
          role: {
            select: {
              id: true,
              name: true,
              key: true,
            },
          },
        },
      });

      return {
        message: 'Profile fetched successfully',
        data,
      };
    } catch (error) {
      ErrorResponse(error)
    }
  }
}
