import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccessService } from '../../../core/auth/access.service';
import { mockForbidden } from '../../../core/mock/mock-access';
import { mockError, mockResponse } from '../../../core/mock/mock-response';
import { teamSeats } from '../../../core/mock/team-roster';
import { createRandom } from '../../../core/mock/random';
import { PlanId } from '../../../core/models/plan';
import { storage } from '../../../core/storage/local-storage';
import { fmt } from '../../../shared/utils/format';
import { BillingApi } from './billing.api';
import {
  BillingCycle,
  BillingOverview,
  Invoice,
  PaymentMethod,
  PaymentMethodUpdate,
  PlanOffer,
  Subscription,
} from './billing.models';
import { cardBrand } from './card';

const PLAN_OFFERS: PlanOffer[] = [
  {
    id: 'starter',
    name: 'Starter',
    description: 'For founders validating their first revenue.',
    monthly: 29,
    yearly: 24,
    features: ['Up to 3 seats', '100k tracked events / mo', 'Core revenue dashboards', 'Email support'],
  },
  {
    id: 'growth',
    name: 'Growth',
    description: 'For teams scaling a repeatable go-to-market.',
    monthly: 99,
    yearly: 82,
    features: ['Up to 10 seats', '1M tracked events / mo', 'Cohorts & retention', 'Slack alerts', 'Priority support'],
    highlighted: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    description: 'Advanced analytics for multi-product companies.',
    monthly: 299,
    yearly: 249,
    features: ['Unlimited seats', '10M tracked events / mo', 'SSO & audit log', 'Data warehouse sync', 'Dedicated CSM'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Custom contracts, security reviews and SLAs.',
    monthly: 0,
    yearly: 0,
    features: ['Everything in Scale', 'Custom event volume', '99.95% uptime SLA', 'On-prem / VPC option'],
    custom: true,
  },
];

const priceOf = (plan: PlanId, cycle: BillingCycle) => {
  const offer = PLAN_OFFERS.find((p) => p.id === plan)!;
  return cycle === 'monthly' ? offer.monthly : offer.yearly * 12;
};

/** Fake billing backend; the subscription is persisted so plan changes survive reloads. */
@Injectable()
export class MockBillingApi extends BillingApi {
  private readonly access = inject(AccessService);

  private subscription(): Subscription {
    const now = new Date();
    return storage.get<Subscription>('mock.subscription', {
      plan: 'growth',
      cycle: 'monthly',
      amount: 99,
      status: 'active',
      currentPeriodEnd: new Date(now.getFullYear(), now.getMonth() + 1, 3).toISOString(),
      cancelAtPeriodEnd: false,
    });
  }

  private paymentMethod(): PaymentMethod {
    return storage.get<PaymentMethod>('mock.paymentMethod', {
      brand: 'visa',
      last4: '4242',
      expMonth: 8,
      expYear: new Date().getFullYear() + 2,
      billingEmail: 'billing@providentia.app',
    });
  }

  getOverview(): Observable<BillingOverview> {
    const denied = mockForbidden(this.access, 'billing.view');
    if (denied) return denied;
    return mockResponse(() => ({
      subscription: this.subscription(),
      usage: [
        { id: 'seats', label: 'Team seats', ...teamSeats(this.subscription().plan), unit: 'seats' },
        { id: 'events', label: 'Tracked events', used: 742_310, limit: 1_000_000, unit: 'events' },
        { id: 'api', label: 'API requests', used: 186_420, limit: 500_000, unit: 'requests' },
        { id: 'dashboards', label: 'Saved dashboards', used: 14, limit: 25, unit: 'dashboards' },
      ],
      paymentMethod: this.paymentMethod(),
      invoices: this.invoices(),
      plans: PLAN_OFFERS,
    }));
  }

  changePlan(plan: PlanId, cycle: BillingCycle): Observable<Subscription> {
    const denied = mockForbidden(this.access, 'billing.manage');
    if (denied) return denied;
    const seats = teamSeats(plan);
    if (seats.limit !== null && seats.used > seats.limit) {
      return mockError(
        `Your team uses ${seats.used} seats and this plan includes ${seats.limit}. Remove members or pending invites first.`,
        422,
      );
    }
    return mockResponse(() => {
      const next = { ...this.subscription(), plan, cycle, amount: priceOf(plan, cycle), cancelAtPeriodEnd: false };
      storage.set('mock.subscription', next);
      return next;
    });
  }

  updatePaymentMethod({ cardNumber, expMonth, expYear, billingEmail }: PaymentMethodUpdate): Observable<PaymentMethod> {
    const denied = mockForbidden(this.access, 'billing.manage');
    if (denied) return denied;
    const brand = cardBrand(cardNumber);
    if (!brand) return mockError('This card type is not supported.', 422);
    return mockResponse(() => {
      // Like a real provider, only the brand and last four digits are kept.
      const method: PaymentMethod = { brand, last4: cardNumber.replace(/\D/g, '').slice(-4), expMonth, expYear, billingEmail };
      storage.set('mock.paymentMethod', method);
      return method;
    });
  }

  setCancelAtPeriodEnd(cancel: boolean): Observable<Subscription> {
    const denied = mockForbidden(this.access, 'billing.manage');
    if (denied) return denied;
    return mockResponse(() => {
      const next = { ...this.subscription(), cancelAtPeriodEnd: cancel };
      storage.set('mock.subscription', next);
      return next;
    });
  }

  downloadInvoice(invoice: Invoice): Observable<Blob> {
    return mockResponse(
      () =>
        new Blob(
          [
            `PROVIDENTIA LABS — INVOICE ${invoice.number}\n\n` +
              `Date:        ${fmt.date(invoice.date)}\n` +
              `Description: ${invoice.description}\n` +
              `Amount:      ${fmt.currencyCents(invoice.amount)}\n` +
              `Status:      ${invoice.status.toUpperCase()}\n\n` +
              `This is a demo invoice generated by the mock billing API.\n`,
          ],
          { type: 'text/plain' },
        ),
    );
  }

  private invoices(): Invoice[] {
    const rnd = createRandom(808);
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 3);
      const plan = i < 5 ? 'Growth' : 'Starter';
      const base = i < 5 ? 99 : 29;
      const overage = rnd.bool(0.25) ? rnd.int(1, 4) * 10 : 0;
      const status = i === 4 ? 'failed' : i === 7 ? 'refunded' : 'paid';
      return {
        id: `in_${(2048 - i).toString(36)}`,
        number: `INV-${2048 - i}`,
        date: date.toISOString(),
        amount: base + overage,
        status,
        description: `${plan} plan — ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}${overage ? ' + event overage' : ''}`,
      } satisfies Invoice;
    });
  }
}
