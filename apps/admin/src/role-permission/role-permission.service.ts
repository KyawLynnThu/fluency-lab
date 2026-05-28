import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { QueryRolessDto } from './dto/query-roles.dto';
import { RolesDto } from './dto/roles.dto';
import { PrismaService } from '@app/prisma/prisma';
import { Pagination } from '../lib/decorators/interfaces/pagination.interface';
import { PrismaClient, Prisma } from '@app/prisma/generated/client';

@Injectable()
export class RolePermissionService {

  private prismaClient: PrismaClient;
  constructor(
    @Inject('IOREDIS_CLIENT')
    private readonly redisClient: Redis,
    private prisma: PrismaService,
  ) {
    this.prismaClient = this.prisma.getClient();
  }

  async create(data: RolesDto) {
    try {
      const roleKey = data.name
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_')
        .toString();

      const existingRole = await this.prismaClient.roles.findFirst({
        where: { key: roleKey },
      });

      if (existingRole) {
        throw new HttpException('Role Name Already Exist', HttpStatus.CONFLICT);
      }

      const result = await this.prismaClient.$transaction(async (prisma) => {
        const newRole = await prisma.roles.create({
          data: {
            name: data.name,
            key: roleKey,
          },
        });

        const rolePermissions = data.permission_ids.map(
          (permissionId: string) => ({
            roleId: newRole.id,
            permissionId: permissionId,
          }),
        );

        await prisma.rolePermissions.createMany({
          data: rolePermissions,
          skipDuplicates: true,
        });

        return newRole;
      });

      const roles = await this.prismaClient.roles.findUnique({
        where: { id: result.id },
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      return { data: roles };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAllRoles(
    paginationParams: Pagination,
    query: QueryRolessDto,
  ) {
    try {
      const { page, page_size, skip, take } = paginationParams || {};
      const { search } = query;
      const whereClause: Prisma.RolesWhereInput = {
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      };

      const roles = await this.prismaClient.roles.findMany({
        where: { ...whereClause },
        ...(skip && { skip }),
        ...(take && { take }),
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          status: true,
          createdAt: true,
        },
      });

      const total = await this.prismaClient.roles.count({
        where: { ...whereClause },
      });
      const pageCount = page_size ? Math.ceil(total / page_size) : undefined;
      return {
        ...(paginationParams && {
          currentPage: page,
          rowPerPage: page_size,
          pageCount,
        }),
        data: roles,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findOne(role_id: string) {
    try {
      const roles = await this.prismaClient.roles.findUnique({
        where: { id: role_id },
        include: {
          rolePermissions: {
            select: {
              id: true,
              permission: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
          _count: {
            select: {
              admins: true,
            },
          },
        },
      });

      if (!roles) {
        throw new HttpException('Role Not Found', HttpStatus.NOT_FOUND);
      }

      return { data: roles };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async update(roleId: string, data: RolesDto) {
    try {
      const { name, permission_ids } = data;

      const findRole = await this.prismaClient.roles.findUnique({
        where: { id: roleId },
      });

      if (!findRole) {
        throw new HttpException('Role Not Found', HttpStatus.NOT_FOUND);
      }

      const roleKey = name.trim().toUpperCase().replace(/\s+/g, '_');

      const roleWithSameKey = await this.prismaClient.roles.findFirst({
        where: {
          key: roleKey,
          id: {
            not: roleId,
          },
        },
      });

      if (roleWithSameKey) {
        throw new HttpException('Role Name Already Exist', HttpStatus.CONFLICT);
      }

      const result = await this.prismaClient.$transaction(async (prisma) => {
        const updatedRole = await this.prismaClient.roles.update({
          where: { id: roleId },
          data: {
            name,
            key: roleKey,
          },
        });

        await prisma.rolePermissions.deleteMany({
          where: { roleId },
        });

        const rolePermissions = permission_ids.map((permissionId: string) => ({
          roleId,
          permissionId,
        }));

        await this.prismaClient.rolePermissions.createMany({
          data: rolePermissions,
        });

        return updatedRole;
      });

      const redisTokenKey = `admin:*:token:${result.id}`;
      const existingLoginRole = await this.redisClient.keys(redisTokenKey);

      if (existingLoginRole.length > 0) {
        await this.redisClient.del(existingLoginRole);
      }

      const roles = await this.prismaClient.roles.findUnique({
        where: { id: result.id },
        include: {
          rolePermissions: {
            include: {
              permission: true,
            },
          },
        },
      });

      if (!roles) {
        throw new HttpException('Role Not Found', HttpStatus.NOT_FOUND);
      }

      return { data: roles };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async changeStatus(role_id: string) {
    try {
      const roles = await this.prismaClient.roles.findUnique({
        where: { id: role_id },
      });

      if (!roles) {
        throw new HttpException('Role Not Found', HttpStatus.NOT_FOUND);
      }

      const updatedRole = await this.prismaClient.roles.update({
        where: { id: role_id },
        data: { status: !roles.status },
      });

      const redisTokenKey = `admin:*:token:${role_id}`;
      const existingLoginRole = await this.redisClient.keys(redisTokenKey);

      if (existingLoginRole.length > 0) {
        await this.redisClient.del(existingLoginRole);
      }

      return { data: updatedRole };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  async findAllPermissions() {
    try {
      const permissions = await this.prismaClient.permissions.findMany({
        select: {
          id: true,
          title: true,
          name: true,
          key: true,
        },
      });

      const groupedPermissions = permissions.reduce(
        (acc, { title, name, key, id }) => {
          if (!acc[title]) {
            acc[title] = [];
          }
          acc[title].push({ name, key, id });
          return acc;
        },
        {} as Record<string, { name: string; key: string; id: string }[]>,
      );
      return {
        data: groupedPermissions,
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      throw new HttpException(
        'Internal server error',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
