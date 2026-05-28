import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AdminAuthDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  login_id: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  password: string;
}

export interface IAdminLoginResponse {
  id: string;
  loginId: string;
  avatar: string | null;
  name: string;
  status: boolean;
  roleId: string | null;
  role: IFormattedPermissions | null;
  isSuperAdmin: boolean;
}

export interface IJwtPayloadAdmin {
  id: string;
  loginId: string;
  roleId: string | null;
  avatar: string | null;
  role: IFormattedPermissions | null;
  isSuperAdmin: boolean;
}

export interface IFormattedPermissions {
  id: string;
  name: string;
  key: string;
  status: boolean;
  permissions: string[];
}

export interface IAuthPayload {
  id: string;
  role: IFormattedPermissions | null;
  roleId: string | null;
  isSuperAdmin: boolean;
  token: string;
}

export interface ICompressedPayload {
  data: string;
}
