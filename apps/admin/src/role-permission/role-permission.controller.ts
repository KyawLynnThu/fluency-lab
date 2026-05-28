import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';

import { JwtAdminAuthGuard } from '../auth/guard/jwt-admin-auth.guard';
import { rbacGuardWithPermissions } from '../auth/guard/rbac-guard.factory';
import {
  PaginationParams,
} from '../lib/decorators/pagination.decorators';

import { QueryRolessDto } from './dto/query-roles.dto';
import { RolesDto } from './dto/roles.dto';
import { RolePermissionService } from './role-permission.service';
import type { Pagination } from '../lib/decorators/interfaces/pagination.interface';

@Controller('roles')
@UseGuards(JwtAdminAuthGuard)
export class RolePermissionController {
  constructor(private readonly rolePermissionService: RolePermissionService) { }

  @Get('permissions')
  @UseGuards(rbacGuardWithPermissions('create_role'))
  findAllPermission() {
    return this.rolePermissionService.findAllPermissions();
  }

  @Post('')
  @UseGuards(rbacGuardWithPermissions('create_role'))
  create(@Body() rolesDto: RolesDto) {
    return this.rolePermissionService.create(rolesDto);
  }

  @Get('')
  @UseGuards(rbacGuardWithPermissions('view_role'))
  findAll(
    @PaginationParams() paginationParams: Pagination,
    @Query() query: QueryRolessDto,
  ) {
    return this.rolePermissionService.findAllRoles(
      paginationParams,
      query
    );
  }

  @Get(':id')
  @UseGuards(rbacGuardWithPermissions('view_role'))
  findOne(@Param('id') id: string) {
    return this.rolePermissionService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(rbacGuardWithPermissions('update_role'))
  update(@Param('id') id: string, @Body() rolesDto: RolesDto) {
    return this.rolePermissionService.update(id, rolesDto);
  }

  @Patch(':id/change-status')
  @UseGuards(rbacGuardWithPermissions('update_role'))
  changeStatus(@Param('id') id: string) {
    return this.rolePermissionService.changeStatus(id);
  }
}
