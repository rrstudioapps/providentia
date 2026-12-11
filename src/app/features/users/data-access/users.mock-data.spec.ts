import { HISTORY_MONTHS, REVENUE_HISTORY } from '../../../core/mock/revenue-history';
import { PLAN_IDS } from '../../../core/models/plan';
import { buildUsers } from './users.mock-data';

describe('buildUsers (mock data)', () => {
  const users = buildUsers();
  const paying = users.filter((u) => u.status === 'active' || u.status === 'past_due');

  it('has, per plan, as many paying accounts as the Overview shows', () => {
    for (const plan of PLAN_IDS) {
      expect(paying.filter((u) => u.plan === plan)).toHaveLength(REVENUE_HISTORY[plan][HISTORY_MONTHS - 1].customers);
    }
  });

  it("adds up each plan's MRR to the plan's revenue", () => {
    for (const plan of PLAN_IDS) {
      const accounts = paying.filter((u) => u.plan === plan);
      const sum = accounts.reduce((s, u) => s + u.mrr, 0);
      expect(Math.abs(sum - REVENUE_HISTORY[plan][HISTORY_MONTHS - 1].mrr)).toBeLessThanOrEqual(accounts.length); // per-account rounding
    }
  });

  it('is deterministic and only bills paying accounts', () => {
    expect(buildUsers().map((u) => u.id + u.mrr)).toEqual(users.map((u) => u.id + u.mrr));
    expect(users.filter((u) => u.status === 'trialing' || u.status === 'churned').every((u) => u.mrr === 0)).toBe(true);
  });

  it('gives every customer a different name', () => {
    expect(new Set(users.map((u) => u.name)).size).toBe(users.length);
  });
});
