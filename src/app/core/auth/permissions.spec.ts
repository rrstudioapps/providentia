import { UserRole } from './auth.models';
import { ASSIGNABLE_ROLES, Permission, ROLE_OPTIONS, roleCan, roleLabel } from './permissions';

const ALL: Permission[] = [
  'users.write',
  'users.delete',
  'users.impersonate',
  'reports.write',
  'billing.view',
  'billing.manage',
  'team.manage',
  'developers.manage',
];

/** Expected matrix, written out on purpose so a change to ROLE_PERMISSIONS must be a conscious one. */
const EXPECTED: Record<UserRole, Permission[]> = {
  owner: ALL,
  admin: ALL.filter((p) => p !== 'billing.manage'),
  member: ['users.write', 'reports.write'],
  viewer: [],
};

describe('permissions', () => {
  for (const role of Object.keys(EXPECTED) as UserRole[]) {
    describe(role, () => {
      it.each(ALL)('%s', (permission) => {
        expect(roleCan(role, permission)).toBe(EXPECTED[role].includes(permission));
      });
    });
  }

  it('grants nothing without a role', () => {
    for (const p of ALL) {
      expect(roleCan(null, p)).toBe(false);
      expect(roleCan(undefined, p)).toBe(false);
    }
  });

  it('labels every role and keeps the owner out of the assignable ones', () => {
    expect(ROLE_OPTIONS.map((r) => r.value)).toEqual(['owner', 'admin', 'member', 'viewer']);
    expect(ASSIGNABLE_ROLES.map((r) => r.value)).toEqual(['admin', 'member', 'viewer']);
    expect(roleLabel('admin')).toBe('Admin');
  });
});
