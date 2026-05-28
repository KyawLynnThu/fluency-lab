export interface IAuthRequest extends Request {
  user: {
    id: string;
    role: IFormattedPermissions | null;
    role_id: string | null;
    admin_type: string;
    token: string;
  };
}

export interface IFormattedPermissions {
  id: string;
  name: string;
  key: string;
  status: boolean;
  permissions: string[];
}
