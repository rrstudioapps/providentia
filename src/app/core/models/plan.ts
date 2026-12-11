/** Subscription plans of the (fictional) SaaS product, shared by several features. */
export type PlanId = 'starter' | 'growth' | 'scale' | 'enterprise';

export interface PlanInfo {
  id: PlanId;
  name: string;
  /** Monthly list price in USD (enterprise = typical contract value). */
  price: number;
}

export const PLANS: Record<PlanId, PlanInfo> = {
  starter: { id: 'starter', name: 'Starter', price: 29 },
  growth: { id: 'growth', name: 'Growth', price: 99 },
  scale: { id: 'scale', name: 'Scale', price: 299 },
  enterprise: { id: 'enterprise', name: 'Enterprise', price: 1450 },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];
