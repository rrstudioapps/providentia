import { Routes } from '@angular/router';
import { apiProvider } from '../../core/api/provide-api';
import { SettingsApi } from './data-access/settings.api';
import { HttpSettingsApi } from './data-access/settings.api.http';
import { MockSettingsApi } from './data-access/settings.api.mock';
import { SettingsLayout } from './settings-layout';
import { TeamApi } from '../team/data-access/team.api';
import { HttpTeamApi } from '../team/data-access/team.api.http';
import { MockTeamApi } from '../team/data-access/team.api.mock';
import { DevelopersApi } from '../developers/data-access/developers.api';
import { HttpDevelopersApi } from '../developers/data-access/developers.api.http';
import { MockDevelopersApi } from '../developers/data-access/developers.api.mock';

/** Each settings tab is its own lazy child route (deep-linkable: /settings/security). */
export default [
  {
    path: '',
    component: SettingsLayout,
    providers: [apiProvider(SettingsApi, { mock: MockSettingsApi, http: HttpSettingsApi })],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'profile' },
      {
        path: 'profile',
        title: 'Profile · Settings · Providentia',
        loadComponent: () => import('./profile/profile-settings').then((m) => m.ProfileSettings),
      },
      {
        path: 'notifications',
        title: 'Notifications · Settings · Providentia',
        loadComponent: () =>
          import('./notifications/notification-settings').then((m) => m.NotificationSettings),
      },
      {
        path: 'appearance',
        title: 'Appearance · Settings · Providentia',
        loadComponent: () =>
          import('./appearance/appearance-settings').then((m) => m.AppearanceSettings),
      },
      {
        path: 'security',
        title: 'Security · Settings · Providentia',
        loadComponent: () =>
          import('./security/security-settings').then((m) => m.SecuritySettingsPage),
      },
      {
        path: 'team',
        title: 'Team · Settings · Providentia',
        providers: [apiProvider(TeamApi, { mock: MockTeamApi, http: HttpTeamApi })],
        loadComponent: () => import('./team/team-settings').then((m) => m.TeamSettings),
      },
      {
        path: 'developers',
        title: 'API & webhooks · Settings · Providentia',
        providers: [apiProvider(DevelopersApi, { mock: MockDevelopersApi, http: HttpDevelopersApi })],
        loadComponent: () =>
          import('./developers/developers-settings').then((m) => m.DevelopersSettings),
      },
    ],
  },
] satisfies Routes;
