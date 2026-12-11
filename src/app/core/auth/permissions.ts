import { UserRole } from './auth.models';

/**
 * Everything the UI may hide or block depending on the signed-in user's role.
 * The frontend only adapts the interface: a real backend must enforce the same rules
 * (the mock APIs do, answering 403 like a server would).
 */
export type Permission =
  | 'users.write' // invite and edit customers
  | 'users.delete' // delete customers (single and bulk)
  | 'users.impersonate' // "View as customer"
  | 'reports.write' // save, rename and delete saved reports
  | 'billing.view' // open the Billing page
  | 'billing.manage' // change plan, cancel/resume, update the payment method
  | 'team.manage' // invite members, change roles, remove members, manage invites
  | 'developers.manage'; // create and revoke API keys, manage webhook endpoints

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  owner: ['users.write', 'users.delete', 'users.impersonate', 'reports.write', 'billing.view', 'billing.manage', 'team.manage', 'developers.manage'],
  admin: ['users.write', 'users.delete', 'users.impersonate', 'reports.write', 'billing.view', 'team.manage', 'developers.manage'],
  member: ['users.write', 'reports.write'],
  viewer: [],
};

export function roleCan(role: UserRole | null | undefined, permission: Permission): boolean {
  return !!role && ROLE_PERMISSIONS[role].includes(permission);
}

export interface RoleOption {
  value: UserRole;
  label: string;
  description: string;
}

/** Labels and one-line descriptions, used by the Team page and the role preview menu. */
export const ROLE_OPTIONS: readonly RoleOption[] = [
  { value: 'owner', label: 'Owner', description: 'Full access, including billing and plan changes.' },
  { value: 'admin', label: 'Admin', description: 'Manages the team and customers; can view billing.' },
  { value: 'member', label: 'Member', description: 'Works with customers and reports; cannot delete.' },
  { value: 'viewer', label: 'Viewer', description: 'Read-only access to dashboards, customers and reports.' },
];

export const roleLabel = (role: UserRole): string => ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role;

/** Roles that can be given through invitations or role changes (there is exactly one owner). */
export const ASSIGNABLE_ROLES: readonly RoleOption[] = ROLE_OPTIONS.filter((r) => r.value !== 'owner');
