import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { PlanId } from '../../../core/models/plan';
import { BillingApi } from './billing.api';
import { BillingCycle, BillingOverview, Invoice, PaymentMethod, PaymentMethodUpdate, Subscription } from './billing.models';

/**
 * Expects:
 *   GET   {baseUrl}/billing                       → BillingOverview
 *   PUT   {baseUrl}/billing/subscription          { plan, cycle } → Subscription
 *   PATCH {baseUrl}/billing/subscription          { cancelAtPeriodEnd } → Subscription
 *   PUT   {baseUrl}/billing/payment-method        PaymentMethodUpdate → PaymentMethod
 *   GET   {baseUrl}/billing/invoices/:id/pdf      → application/pdf
 * Typically backed by Stripe / Paddle / Lemon Squeezy on the server.
 */
@Injectable()
export class HttpBillingApi extends BillingApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getOverview(): Observable<BillingOverview> {
    return this.http.get<BillingOverview>(`${this.baseUrl}/billing`);
  }

  changePlan(plan: PlanId, cycle: BillingCycle): Observable<Subscription> {
    return this.http.put<Subscription>(`${this.baseUrl}/billing/subscription`, { plan, cycle });
  }

  setCancelAtPeriodEnd(cancelAtPeriodEnd: boolean): Observable<Subscription> {
    return this.http.patch<Subscription>(`${this.baseUrl}/billing/subscription`, { cancelAtPeriodEnd });
  }

  /** See PaymentMethodUpdate: in production, send your payment provider's token rather than the card. */
  updatePaymentMethod(update: PaymentMethodUpdate): Observable<PaymentMethod> {
    return this.http.put<PaymentMethod>(`${this.baseUrl}/billing/payment-method`, update);
  }

  downloadInvoice(invoice: Invoice): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/billing/invoices/${invoice.id}/pdf`, { responseType: 'blob' });
  }
}
