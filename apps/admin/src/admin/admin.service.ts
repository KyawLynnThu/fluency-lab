import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as cryptoJs from 'crypto-js';
import Redis from 'ioredis';

import {
  AdminDto,
  ChangePasswordDto,
  ProfilePhotoUpdateDto,
} from './dto/admins.dto';
import { QueryAdminsDto } from './dto/query-admins.dto';
import { PrismaService } from '@app/prisma/prisma';
import type { Pagination } from '../lib/decorators/interfaces/pagination.interface';
import { ErrorResponse } from '../lib/helpers/error-response';
import { PrismaClient, Prisma } from '@app/prisma/generated/client';

@Injectable()
export class AdminService {
  private prismaClient: PrismaClient;
  private adminPswEncryptKey: string;
  constructor(
    @Inject('IOREDIS_CLIENT')
    private readonly redisClient: Redis,
    private configService: ConfigService,
    private prisma: PrismaService,
  ) {
    this.prismaClient = this.prisma.getClient();
    this.adminPswEncryptKey = this.configService.getOrThrow<string>('ADMIN_PASSWORD_HASH_KEY');
  }

  async create(data: AdminDto) {
    try {
      // const loginId = await this.generateUniqueLoginId();

      const hash_password = cryptoJs.AES.encrypt(
        data.password,
        this.adminPswEncryptKey,
      ).toString();
      const bcryptPassword = bcrypt.hashSync(data.password, 10);

      return await this.prismaClient.$transaction(async (prisma) => {
        const emailPhoneConflict = await prisma.admins.findFirst({
          where: {
            OR: [
              {
                email: { contains: data.email, mode: 'insensitive' },
              },
              {
                phone: { contains: data.phone, mode: 'insensitive' },
              },
              {
                loginId: data.login_id,
              },
            ],
            deletedAt: null,
          },
        });
        if (emailPhoneConflict) {
          if (emailPhoneConflict.loginId === data.login_id) {
            throw new HttpException(
              'Login ID Already in Used.',
              HttpStatus.CONFLICT,
            );
          }
          if (emailPhoneConflict.email === data.email) {
            throw new HttpException(
              'Email Already in Used.',
              HttpStatus.CONFLICT,
            );
          }
          if (emailPhoneConflict.phone === data.phone) {
            throw new HttpException(
              'Phone Already in Used.',
              HttpStatus.CONFLICT,
            );
          }
        }

        const admin = await this.prismaClient.admins.create({
          data: {
            name: data.name,
            loginId: data.login_id,
            email: data.email ?? null,
            phone: data.phone ?? null,
            password: bcryptPassword,
            encryptPassword: hash_password,
            avatar: data.profile_image_url ?? null,
            roleId: data.role_id ?? null,
            status: data.status,
          },
        });

        return { data: admin, message: 'Admin created successfully' };
      });
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async findAll(paginationParams: Pagination, filters: QueryAdminsDto) {
    try {
      const { page, page_size, skip, take } = paginationParams || {};
      const { search, status, role_id, type } = filters;

      const whereClause: Prisma.AdminsWhereInput = {
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { loginId: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
          ],
        }),
        ...(role_id && {
          role_id: role_id,
        }),
        ...(type ? { type } : { type: { notIn: ['SUPER'] } }),
        ...(status && { status }),
      };

      const admin = await this.prismaClient.admins.findMany({
        where: { ...whereClause },
        select: {
          id: true,
          loginId: true,
          name: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          updatedAt: true,
          role: {
            select: {
              id: true,
              name: true,
            },
          },
          avatar: true,
        },
        ...(skip && { skip }),
        ...(take && { take }),
        orderBy: {
          createdAt: 'desc',
        },
      });

      const total = await this.prismaClient.admins.count({
        where: { ...whereClause },
      });
      const pageCount = page_size ? Math.ceil(total / page_size) : undefined;
      return {
        ...(paginationParams && {
          currentPage: page,
          rowPerPage: page_size,
          pageCount,
        }),
        data: admin,
      };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async findOne(id: string) {
    try {
      const admin = await this.prismaClient.admins.findFirst({
        where: { id },
        include: { role: true },
      });
      if (!admin) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      return { data: admin };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async getAdminProfile(id: string, admin_type: string) {
    try {
      const admin = await this.prismaClient.admins.findFirst({
        where: {
          id,
        },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });
      if (!admin) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      return { data: admin };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async update(id: string, data: AdminDto) {
    try {
      const dbData = await this.prismaClient.admins.findFirst({
        where: { id },
      });

      if (!dbData) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      const conflictConditions: Prisma.AdminsWhereInput[] = [];
      if (data.email) {
        conflictConditions.push({
          email: { equals: data.email, mode: 'insensitive' },
        });
      }
      if (data.phone) {
        conflictConditions.push({
          phone: { equals: data.phone, mode: 'insensitive' },
        });
      }

      if (conflictConditions.length > 0) {
        const emailPhoneConflict = await this.prismaClient.admins.findFirst({
          where: {
            NOT: { id },
            OR: conflictConditions,
            deletedAt: null,
          },
        });

        if (emailPhoneConflict) {
          throw new HttpException(
            'Email or Phone Already in Used.',
            HttpStatus.CONFLICT,
          );
        }
      }

      let bcryptPassword = dbData.password;
      let encryptPassword = dbData.encryptPassword;

      if (data.password) {
        encryptPassword = cryptoJs.AES.encrypt(
          data.password,
          this.adminPswEncryptKey,
        ).toString();
        bcryptPassword = bcrypt.hashSync(data.password, 10);
      }

      const admin = await this.prismaClient.admins.update({
        where: {
          id,
        },
        data: {
          name: data.name ?? dbData.name,
          email: data.email ?? dbData.email,
          phone: data.phone ?? dbData.phone,
          password: bcryptPassword,
          encryptPassword,
          avatar: data.profile_image_url ?? null,
          status: data.status,
          roleId: data.role_id,
        },
      });

      if (
        data.status === false ||
        data.role_id !== dbData.roleId
      ) {
        const redisTokenKey = `admin:${id}:token:*`;
        const existingLoginAdmin = await this.redisClient.keys(redisTokenKey);

        if (existingLoginAdmin.length > 0) {
          await this.redisClient.del(existingLoginAdmin);
        }
      }
      return { data: admin };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async updateProfile(id: string, data: ProfilePhotoUpdateDto) {
    try {
      const dbData = await this.prismaClient.admins.findFirst({
        where: { id },
      });

      if (!dbData) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      const updatedAdmin = await this.prismaClient.admins.update({
        where: {
          id: dbData.id,
        },
        data: {
          avatar: data.profile_image_url,
        },
      });

      return { data: updatedAdmin };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async changePassword(id: string, data: ChangePasswordDto) {
    try {
      const dbData = await this.prismaClient.admins.findFirst({
        where: { id },
      });

      if (!dbData) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      const checkPassword = bcrypt.compareSync(
        data.old_password,
        dbData.password,
      );
      if (!checkPassword) {
        throw new HttpException(
          'Old Password Incorrect',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }

      const comparePassword = bcrypt.compareSync(
        data.new_password,
        dbData.password,
      );
      if (comparePassword) {
        throw new HttpException(
          'New Password cannot be same as old password',
          HttpStatus.UNPROCESSABLE_ENTITY,
        );
      }

      const encryptPassword = cryptoJs.AES.encrypt(
        data.new_password,
        this.adminPswEncryptKey,
      ).toString();
      const bcryptPassword = bcrypt.hashSync(data.new_password, 10);

      const admin = await this.prismaClient.admins.update({
        where: {
          id: dbData.id,
        },
        data: {
          password: bcryptPassword,
          encryptPassword,
        },
      });

      const {
        password: passwordHash,
        encryptPassword: _,
        ...adminWithoutSensitiveFields
      } = admin;

      return { data: adminWithoutSensitiveFields };
    } catch (error) {
      ErrorResponse(error);
    }
  }

  async changeStatus(admin_id: string) {
    try {
      const admin = await this.prismaClient.admins.findUnique({
        where: { id: admin_id },
      });

      if (!admin) {
        throw new HttpException('Admin Not Found', HttpStatus.NOT_FOUND);
      }

      const updatedStatus = await this.prismaClient.admins.update({
        where: { id: admin_id },
        data: { status: !admin.status },
      });

      if (!admin.status === false) {
        const redisTokenKey = `admin:${admin_id}:token:*`;
        const existingLoginAdmin = await this.redisClient.keys(redisTokenKey);

        if (existingLoginAdmin.length > 0) {
          await this.redisClient.del(existingLoginAdmin);
        }
      }

      return { data: updatedStatus };
    } catch (error) {
      ErrorResponse(error);
    }
  }
}
