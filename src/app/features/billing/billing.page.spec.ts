import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { signInForTest } from '../../../testing/session';
import { ApiError } from '../../core/mock/mock-response';
import { BillingApi } from './data-access/billing.api';
import { BillingPage } from './billing.page';

describe('BillingPage', () => {
  beforeEach(() => localStorage.clear());

  it('shows the error and a Retry button when billing data fails to load', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        signInForTest('owner'),
        { provide: BillingApi, useValue: { getOverview: () => throwError(() => new ApiError('Billing is down.', 503)) } },
      ],
    });
    const fixture = TestBed.createComponent(BillingPage);
    await fixture.whenStable();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Billing is down.');
    expect(alert?.textContent).toContain('Retry');
  });
});
