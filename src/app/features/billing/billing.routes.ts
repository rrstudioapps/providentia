import { Routes } from '@angular/router';
import { apiProvider } from '../../core/api/provide-api';
import { BillingApi } from './data-access/billing.api';
import { HttpBillingApi } from './data-access/billing.api.http';
import { MockBillingApi } from './data-access/billing.api.mock';
import { BillingPage } from './billing.page';

export default [
  {
    path: '',
    providers: [apiProvider(BillingApi, { mock: MockBillingApi, http: HttpBillingApi })],
    component: BillingPage,
  },
] satisfies Routes;
