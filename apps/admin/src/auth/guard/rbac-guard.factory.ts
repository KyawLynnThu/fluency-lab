import { RbacGuard } from './rbac.guard';

export function rbacGuardWithPermissions(...permissions: string[]) {
  return new RbacGuard(permissions);
}
