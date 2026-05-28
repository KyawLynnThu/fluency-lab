import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAdminAuthGuard } from '../auth/guard/jwt-admin-auth.guard';
import { rbacGuardWithPermissions } from '../auth/guard/rbac-guard.factory';
import {
  PaginationParams,
} from '../lib/decorators/pagination.decorators';

import { AdminService } from './admin.service';
import {
  AdminDto,
  ChangePasswordDto,
  ProfilePhotoUpdateDto,
} from './dto/admins.dto';
import { QueryAdminsDto } from './dto/query-admins.dto';
import type { Pagination } from '../lib/decorators/interfaces/pagination.interface';
import type { IAuthRequest } from '../lib/types/auth.type';

@Controller('admin')
@UseGuards(JwtAdminAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) { }

  @Post()
  @UseGuards(rbacGuardWithPermissions('create_admin'))
  async create(@Body() createAdminDto: AdminDto) {
    return await this.adminService.create(createAdminDto);
  }

  @Get()
  @UseGuards(rbacGuardWithPermissions('get_admin'))
  async findAllAdmins(
    @PaginationParams() paginationParams: Pagination,
    @Query()
    filters: QueryAdminsDto,
  ) {
    return await this.adminService.findAll(paginationParams, filters);
  }

  @Get('profile')
  async getOwnProfile(@Req() req: IAuthRequest) {
    const { id, admin_type } = req.user;
    return await this.adminService.getAdminProfile(id, admin_type);
  }

  @Patch('update-password')
  async updatePassword(
    @Req() req: IAuthRequest,
    @Body() body: ChangePasswordDto,
  ) {
    const { id } = req.user;
    return await this.adminService.changePassword(id, body);
  }

  @Get(':id')
  @UseGuards(rbacGuardWithPermissions('get_admin'))
  async findOne(@Param('id') id: string) {
    return await this.adminService.findOne(id);
  }

  @Patch('profile-photo')
  async updateAdminProfile(
    @Req() req: IAuthRequest,
    @Body() body: ProfilePhotoUpdateDto,
  ) {
    const { id } = req.user;
    return await this.adminService.updateProfile(id, body);
  }

  @Patch(':id/change-status')
  @UseGuards(rbacGuardWithPermissions('update_admin'))
  async updateStatus(@Param('id') id: string) {
    return await this.adminService.changeStatus(id);
  }

  @Patch(':id')
  @UseGuards(rbacGuardWithPermissions('update_admin'))
  async updateAdmin(@Param('id') id: string, @Body() body: AdminDto) {
    return await this.adminService.update(id, body);
  }
}
