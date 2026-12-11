import { Permission } from '../core/auth/permissions';
import { IconName } from '../shared/ui/icon';

export interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  badge?: string;
  /** Hidden from menus (and blocked by the route guard) without this permission. */
  permission?: Permission;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

/** Sidebar entries. Add a route in app.routes.ts and an entry here to extend the menu. */
export const NAVIGATION: NavSection[] = [
  {
    items: [
      { label: 'Overview', path: '/overview', icon: 'layout-dashboard' },
      { label: 'Users', path: '/users', icon: 'users' },
      { label: 'Reports', path: '/reports', icon: 'bar-chart' },
    ],
  },
  {
    title: 'Account',
    items: [
      { label: 'Billing', path: '/billing', icon: 'credit-card', permission: 'billing.view' },
      { label: 'Settings', path: '/settings', icon: 'settings' },
    ],
  },
];

/** The navigation without the entries the current role may not open; empty sections are dropped. */
export function allowedNavigation(can: (permission: Permission) => boolean): NavSection[] {
  return NAVIGATION.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.permission || can(item.permission)),
  })).filter((section) => section.items.length > 0);
}
