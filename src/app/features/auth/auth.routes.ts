import { Routes } from '@angular/router';
import { AuthLayout } from '../../layout/auth-layout/auth-layout';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    component: AuthLayout,
    children: [
      // Anonymous visitors landing on "/" go to the login page.
      { path: '', pathMatch: 'full', redirectTo: 'login' },
      {
        path: 'login',
        title: 'Sign in · Providentia',
        loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
      },
      {
        path: 'register',
        title: 'Create account · Providentia',
        loadComponent: () => import('./register/register.page').then((m) => m.RegisterPage),
      },
      {
        path: 'forgot-password',
        title: 'Forgot password · Providentia',
        loadComponent: () =>
          import('./forgot-password/forgot-password.page').then((m) => m.ForgotPasswordPage),
      },
      {
        path: 'reset-password',
        title: 'Reset password · Providentia',
        loadComponent: () =>
          import('./reset-password/reset-password.page').then((m) => m.ResetPasswordPage),
      },
    ],
  },
];
