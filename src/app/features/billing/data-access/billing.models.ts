import { PlanId } from '../../../core/models/plan';

export type BillingCycle = 'monthly' | 'yearly';

export interface Subscription {
  plan: PlanId;
  cycle: BillingCycle;
  /** Amount charged per cycle, USD. */
  amount: number;
  status: 'active' | 'trialing' | 'past_due' | 'canceled';
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export interface UsageMetric {
  id: string;
  label: string;
  used: number;
  /** null = unlimited on the current plan. */
  limit: number | null;
  unit: string;
}

export interface PaymentMethod {
  brand: 'visa' | 'mastercard' | 'amex';
  last4: string;
  expMonth: number;
  expYear: number;
  billingEmail: string;
}

/**
 * Card details from the update form. With a real provider (Stripe, Paddle…) collect the card in
 * its hosted fields instead, so card numbers never reach your server, and send the token it returns.
 */
export interface PaymentMethodUpdate {
  cardNumber: string;
  expMonth: number;
  expYear: number;
  billingEmail: string;
}

export type InvoiceStatus = 'paid' | 'open' | 'failed' | 'refunded';

export interface Invoice {
  id: string;
  number: string;
  date: string;
  amount: number;
  status: InvoiceStatus;
  description: string;
}

export interface PlanOffer {
  id: PlanId;
  name: string;
  description: string;
  monthly: number;
  /** Price per month when billed yearly. */
  yearly: number;
  features: string[];
  highlighted?: boolean;
  custom?: boolean;
}

export interface BillingOverview {
  subscription: Subscription;
  usage: UsageMetric[];
  paymentMethod: PaymentMethod;
  invoices: Invoice[];
  plans: PlanOffer[];
}
