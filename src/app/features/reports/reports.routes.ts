import { Routes } from '@angular/router';
import { apiProvider } from '../../core/api/provide-api';
import { ReportsApi } from './data-access/reports.api';
import { HttpReportsApi } from './data-access/reports.api.http';
import { MockReportsApi } from './data-access/reports.api.mock';
import { ReportsPage } from './reports.page';

export default [
  {
    path: '',
    providers: [apiProvider(ReportsApi, { mock: MockReportsApi, http: HttpReportsApi })],
    component: ReportsPage,
  },
] satisfies Routes;
