import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Observable } from 'rxjs';

import { IAuthPayload } from '../dto/admin.auth.dto';

interface User {
  role: {
    permissions: string[];
  };
}

interface CustomRequest extends Request {
  user: User;
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private requiredPermissions: string[] = []) { }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    if (!this.requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest<CustomRequest>();
    const user = request.user as IAuthPayload;

    if (user.isSuperAdmin) {
      return true;
    }

    if (
      user.isSuperAdmin &&
      this.requiredPermissions.some((permission) => permission === 'dev')
    ) {
      return true;
    }
    const userPermissions = user?.role?.permissions || [];

    const hasPermission = this.requiredPermissions.some((permission) =>
      userPermissions.includes(permission),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        'You do not have permission to access this resource.',
      );
    }

    return true;
  }
}
