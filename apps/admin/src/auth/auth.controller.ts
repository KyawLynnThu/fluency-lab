import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';

import type { IAuthRequest } from '../lib/types/auth.type';

import { AuthService } from './auth.service';
import { AdminAuthDto } from './dto/admin.auth.dto';
import { JwtAdminAuthGuard } from './guard/jwt-admin-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  @Post('login')
  async login(@Body() data: AdminAuthDto) {
    return this.authService.adminLogin(data);
  }

  @Get('logout')
  @UseGuards(JwtAdminAuthGuard)
  async logout(@Req() req: IAuthRequest) {
    const { id, role_id, token } = req.user;
    return this.authService.adminLogout(id, role_id, token);
  }

  @UseGuards(JwtAdminAuthGuard)
  @Get('profile')
  async profile(@Req() req: IAuthRequest) {
    const { id } = req.user;
    return this.authService.adminProfile(id);
  }
}
