import { PLAN_IDS, PlanId } from '../models/plan';
import { createRandom } from './random';

/**
 * Single source of the demo's revenue story: 24 months of per-plan history.
 * Overview, Reports and every other mock that shows MRR derive from it, so the
 * same metric has the same value on every page.
 */
export const HISTORY_MONTHS = 24;

export interface PlanMonth {
  month: string;
  /** Customers at the start of the month. */
  start: number;
  lost: number;
  customers: number;
  mrr: number;
  newMrr: number;
  churnedMrr: number;
  netNewMrr: number;
}

/** Starting point and monthly dynamics per plan (fictional but plausible SaaS numbers). */
const PLAN_PROFILE: Record<PlanId, { customers: number; arpu: number; growth: number; churn: number }> = {
  starter: { customers: 420, arpu: 32, growth: 0.065, churn: 4.2 },
  growth: { customers: 180, arpu: 128, growth: 0.05, churn: 2.4 },
  scale: { customers: 55, arpu: 420, growth: 0.04, churn: 1.4 },
  enterprise: { customers: 9, arpu: 2300, growth: 0.06, churn: 0.7 },
};

const monthStart = (offset: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1)).toISOString().slice(0, 10);
};

/** MRR of each plan just before the first month of the history. */
export const OPENING_MRR: Record<PlanId, number> = Object.fromEntries(
  PLAN_IDS.map((plan) => [plan, PLAN_PROFILE[plan].customers * PLAN_PROFILE[plan].arpu]),
) as Record<PlanId, number>;

/** 24 months of per-plan history, deterministic for a stable demo. */
function buildRevenueHistory(): Record<PlanId, PlanMonth[]> {
  const rnd = createRandom(4242);
  // Randomized rounding keeps small counts (enterprise) from always rounding to 0.
  const count = (v: number) => Math.floor(v + rnd.next());

  const history = {} as Record<PlanId, PlanMonth[]>;
  for (const plan of PLAN_IDS) {
    const profile = PLAN_PROFILE[plan];
    let customers = profile.customers;
    let arpu = profile.arpu;
    let mrr = OPENING_MRR[plan];
    const months: PlanMonth[] = [];

    for (let i = HISTORY_MONTHS - 1; i >= 0; i--) {
      const progress = 1 - i / HISTORY_MONTHS;
      const start = customers;
      const churnRate = Math.max(0.2, profile.churn * (1 - progress * 0.25) + rnd.noise(profile.churn * 0.25));
      const lost = Math.min(start, count((start * churnRate) / 100));
      const added = count(start * profile.growth * rnd.float(0.75, 1.25) * (1 - progress * 0.2));
      customers = start - lost + added;
      arpu *= 1 + rnd.float(0.001, 0.008);

      const nextMrr = customers * arpu;
      months.push({
        month: monthStart(-i),
        start,
        lost,
        customers,
        mrr: nextMrr,
        newMrr: added * arpu * 0.92,
        churnedMrr: lost * arpu * 0.97,
        netNewMrr: nextMrr - mrr,
      });
      mrr = nextMrr;
    }
    history[plan] = months;
  }
  return history;
}

export const REVENUE_HISTORY = buildRevenueHistory();
