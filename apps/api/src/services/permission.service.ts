import { ForbiddenError } from "../errors/AppError.js";
import type { AuthenticatedContext } from "../types/auth.types.js";

const CUSTOMER_ONLY_ROLE = "CUSTOMER";

export function isPrivilegedRole(roleCode: string): boolean {
  return roleCode !== CUSTOMER_ONLY_ROLE;
}

export function hasRole(auth: AuthenticatedContext | undefined, roleCode: string): boolean {
  if (!auth) {
    return false;
  }
  return auth.roles.includes(roleCode);
}

export function hasPermission(
  auth: AuthenticatedContext | undefined,
  permissionCode: string,
): boolean {
  if (!auth) {
    return false;
  }
  return auth.permissions.includes(permissionCode);
}

export function hasAllPermissions(
  auth: AuthenticatedContext | undefined,
  permissionCodes: readonly string[],
): boolean {
  if (!auth || permissionCodes.length === 0) {
    return false;
  }
  return permissionCodes.every((code) => auth.permissions.includes(code));
}

export function hasAnyPermission(
  auth: AuthenticatedContext | undefined,
  permissionCodes: readonly string[],
): boolean {
  if (!auth || permissionCodes.length === 0) {
    return false;
  }
  return permissionCodes.some((code) => auth.permissions.includes(code));
}

/**
 * Enforces that privileged role assignments can only be performed by an active
 * ADMIN-context actor holding the `staff.manage` permission.
 * Public registration flows must NEVER call role assignment for privileged roles.
 */
export function assertCanAssignRole(
  actor: AuthenticatedContext | undefined,
  targetRoleCode: string,
): void {
  if (!isPrivilegedRole(targetRoleCode)) {
    return;
  }

  if (!actor || actor.sessionContext !== "ADMIN" || !hasPermission(actor, "staff.manage")) {
    throw new ForbiddenError("Insufficient permissions to assign privileged roles");
  }
}
