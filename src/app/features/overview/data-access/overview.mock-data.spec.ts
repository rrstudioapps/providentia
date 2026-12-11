import { REVENUE_HISTORY } from '../../../core/mock/revenue-history';
import { PLAN_IDS } from '../../../core/models/plan';
import { buildOverview } from './overview.mock-data';

const latestMrr = () => PLAN_IDS.reduce((s, p) => s + REVENUE_HISTORY[p].at(-1)!.mrr, 0);

describe('buildOverview (mock data)', () => {
  it('shows the MRR of the shared revenue history (same as Reports)', () => {
    const data = buildOverview('12m');
    expect(data.kpis.find((k) => k.id === 'mrr')!.value).toBe(Math.round(latestMrr()));
    expect(data.mrr.at(-1)!.mrr).toBe(Math.round(latestMrr()));
  });

  it('splits current MRR by plan without losing revenue', () => {
    const plans = buildOverview('12m').plans;
    const sum = plans.reduce((s, p) => s + p.mrr, 0);
    expect(Math.abs(sum - latestMrr())).toBeLessThanOrEqual(plans.length); // per-plan rounding
  });

  it('has MRR movements that add up to the month-over-month change', () => {
    const { mrr, movements } = buildOverview('24m');
    for (let i = 1; i < mrr.length; i++) {
      const m = movements[i];
      const net = m.newBusiness + m.expansion + m.contraction + m.churned;
      expect(Math.abs(net - (mrr[i].mrr - mrr[i - 1].mrr))).toBeLessThanOrEqual(6); // rounding of 4 bars + 2 totals
    }
  });
});
