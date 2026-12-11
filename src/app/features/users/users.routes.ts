import { Routes } from '@angular/router';
import { apiProvider } from '../../core/api/provide-api';
import { UsersApi } from './data-access/users.api';
import { HttpUsersApi } from './data-access/users.api.http';
import { MockUsersApi } from './data-access/users.api.mock';
import { UsersPage } from './users.page';

export default [
  {
    path: '',
    providers: [apiProvider(UsersApi, { mock: MockUsersApi, http: HttpUsersApi })],
    component: UsersPage,
  },
] satisfies Routes;
