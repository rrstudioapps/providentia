import { Observable } from 'rxjs';
import { PlanId } from '../../../core/models/plan';
import { BillingCycle, BillingOverview, Invoice, PaymentMethod, PaymentMethodUpdate, Subscription } from './billing.models';

/** Contract for the workspace's own subscription & invoices. */
export abstract class BillingApi {
  abstract getOverview(): Observable<BillingOverview>;
  abstract changePlan(plan: PlanId, cycle: BillingCycle): Observable<Subscription>;
  abstract setCancelAtPeriodEnd(cancel: boolean): Observable<Subscription>;
  abstract updatePaymentMethod(update: PaymentMethodUpdate): Observable<PaymentMethod>;
  abstract downloadInvoice(invoice: Invoice): Observable<Blob>;
}
