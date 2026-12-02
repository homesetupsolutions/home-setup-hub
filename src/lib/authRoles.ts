export interface AuthRoles {
  isAdmin: boolean;
  isStaff: boolean;
}

export async function resolveAuthRoles(
  checkRole: (role: 'admin' | 'staff') => Promise<boolean>,
): Promise<AuthRoles> {
  const [isAdmin, isStaff] = await Promise.all([checkRole('admin'), checkRole('staff')]);
  return { isAdmin, isStaff };
}