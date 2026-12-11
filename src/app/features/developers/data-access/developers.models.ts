export type ApiKeyAccess = 'read' | 'write';

export interface ApiKey {
  id: string;
  name: string;
  /** First 12 characters of the secret (e.g. 'pk_live_3fA9'): the UI shows 'pk_live_3fA9••••'. The full secret is never stored. */
  prefix: string;
  access: ApiKeyAccess;
  createdAt: string;
  /** Name of the member who created it. */
  createdBy: string;
  /** ISO date; null if the key has never been used. */
  lastUsedAt: string | null;
  /** ISO date; null = never expires. A past date = expired key (the UI shows "Expired"). */
  expiresAt: string | null;
}

export type WebhookEvent =
  | 'customer.created'
  | 'customer.updated'
  | 'subscription.created'
  | 'subscription.updated'
  | 'subscription.canceled'
  | 'invoice.paid'
  | 'invoice.payment_failed'
  | 'team.member_added';

export interface WebhookEventInfo {
  value: WebhookEvent;
  group: 'Customers' | 'Subscriptions' | 'Invoices' | 'Team';
  description: string;
}

/** Available events with a short description, used by the dialog checkboxes. */
export const WEBHOOK_EVENTS: readonly WebhookEventInfo[] = [
  { value: 'customer.created', group: 'Customers', description: 'A customer signs up or is invited.' },
  { value: 'customer.updated', group: 'Customers', description: 'A customer changes name, plan or details.' },
  { value: 'subscription.created', group: 'Subscriptions', description: 'A customer starts a subscription.' },
  { value: 'subscription.updated', group: 'Subscriptions', description: 'A plan or billing cycle changes.' },
  { value: 'subscription.canceled', group: 'Subscriptions', description: 'A subscription is canceled.' },
  { value: 'invoice.paid', group: 'Invoices', description: 'An invoice is paid.' },
  { value: 'invoice.payment_failed', group: 'Invoices', description: 'A payment attempt fails.' },
  { value: 'team.member_added', group: 'Team', description: 'Someone joins the workspace.' },
];

export interface WebhookDelivery {
  id: string;
  event: WebhookEvent;
  status: 'succeeded' | 'failed';
  statusCode: number;
  durationMs: number;
  at: string;
}

export interface Webhook {
  id: string;
  url: string;
  description: string;
  events: WebhookEvent[];
  enabled: boolean;
  createdAt: string;
  lastDelivery: WebhookDelivery | null;
}

export interface Developers {
  keys: ApiKey[];
  webhooks: Webhook[];
}

export interface CreateApiKeyRequest {
  name: string;
  access: ApiKeyAccess;
  /** null = never expires. */
  expiresInDays: 30 | 90 | 365 | null;
}

/** `secret` is returned only on creation: it cannot be read afterwards. */
export interface CreatedApiKey {
  developers: Developers;
  secret: string;
}

export interface WebhookRequest {
  url: string;
  description: string;
  events: WebhookEvent[];
}

export type UpdateWebhookRequest = Partial<WebhookRequest> & { enabled?: boolean };
