import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { permissionGuard } from './core/auth/permission.guard';

const GUEST_PATHS = ['login', 'register', 'forgot-password', 'reset-password'];

/**
 * Every feature is lazy loaded: its code is only downloaded when the user
 * navigates to it. The shell itself is lazy too, so the auth pages stay light.
 */
export const routes: Routes = [
  {
    path: '',
    canMatch: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },
  {
    // Post-signup wizard: full screen, outside the shell.
    path: 'onboarding',
    canMatch: [authGuard],
    title: 'Get started · Providentia',
    loadChildren: () => import('./features/onboarding/onboarding.routes'),
  },
  {
    path: '',
    canMatch: [authGuard],
    loadComponent: () => import('./layout/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'overview' },
      {
        path: 'overview',
        title: 'Overview · Providentia',
        loadChildren: () => import('./features/overview/overview.routes'),
      },
      {
        path: 'users',
        title: 'Users · Providentia',
        loadChildren: () => import('./features/users/users.routes'),
      },
      {
        path: 'reports',
        title: 'Reports · Providentia',
        loadChildren: () => import('./features/reports/reports.routes'),
      },
      {
        path: 'billing',
        title: 'Billing · Providentia',
        canActivate: [permissionGuard('billing.view')],
        runGuardsAndResolvers: 'always',
        loadChildren: () => import('./features/billing/billing.routes'),
      },
      {
        path: 'settings',
        title: 'Settings · Providentia',
        loadChildren: () => import('./features/settings/settings.routes'),
      },
      {
        // Rendered in place of a route the current role may not open (see permissionGuard).
        path: 'no-access',
        title: 'No access · Providentia',
        loadComponent: () => import('./features/no-access/no-access.page').then((m) => m.NoAccessPage),
      },
      // Signed-in users opening an auth page land on the dashboard instead of the 404.
      ...GUEST_PATHS.map((path) => ({ path, redirectTo: 'overview' })),
      {
        path: '**',
        title: 'Page not found · Providentia',
        loadComponent: () => import('./features/not-found/not-found.page').then((m) => m.NotFoundPage),
      },
    ],
  },
];
