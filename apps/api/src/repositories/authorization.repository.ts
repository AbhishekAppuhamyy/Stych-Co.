import type { PrismaClient } from "../generated/prisma/client.js";

export interface UserAccessProfile {
  roles: string[];
  permissions: string[];
}

export class AuthorizationRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findRoleByCode(code: string) {
    return this.prisma.role.findUnique({
      where: { code },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        isSystem: true,
      },
    });
  }

  async getUserAccessProfile(userId: string): Promise<UserAccessProfile> {
    const assignments = await this.prisma.userRole.findMany({
      where: { userId },
      select: {
        role: {
          select: {
            code: true,
            rolePermissions: {
              select: {
                permission: {
                  select: {
                    code: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const roleSet = new Set<string>();
    const permissionSet = new Set<string>();

    for (const assignment of assignments) {
      roleSet.add(assignment.role.code);
      for (const rp of assignment.role.rolePermissions) {
        permissionSet.add(rp.permission.code);
      }
    }

    return {
      roles: Array.from(roleSet).sort(),
      permissions: Array.from(permissionSet).sort(),
    };
  }

  async assignRoleByCode(
    userId: string,
    roleCode: string,
    assignedById?: string,
  ): Promise<{ assigned: boolean; roleCode: string }> {
    const role = await this.prisma.role.findUnique({
      where: { code: roleCode },
      select: { id: true, code: true },
    });

    if (!role) {
      throw new Error(`Unknown role code: ${roleCode}`);
    }

    await this.prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId,
          roleId: role.id,
        },
      },
      update: {},
      create: {
        userId,
        roleId: role.id,
        assignedBy: assignedById ?? null,
      },
    });

    return { assigned: true, roleCode: role.code };
  }

  async revokeRoleByCode(userId: string, roleCode: string): Promise<boolean> {
    const role = await this.prisma.role.findUnique({
      where: { code: roleCode },
      select: { id: true },
    });

    if (!role) {
      return false;
    }

    const result = await this.prisma.userRole.deleteMany({
      where: { userId, roleId: role.id },
    });

    return result.count > 0;
  }
}
