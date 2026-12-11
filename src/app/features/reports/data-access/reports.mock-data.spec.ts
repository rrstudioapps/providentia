import { DEFAULT_REPORT, REPORT_METRICS, ReportDefinition, ReportMetric } from './reports.models';
import { runReport } from './reports.mock-data';

const def = (changes: Partial<ReportDefinition>): ReportDefinition => ({ ...DEFAULT_REPORT, ...changes });

describe('runReport (mock data)', () => {
  it('returns one row per month in the range', () => {
    expect(runReport(def({ range: '6m' })).rows).toHaveLength(6);
    expect(runReport(def({ range: '24m' })).rows).toHaveLength(24);
  });

  it('groups months into calendar quarters', () => {
    const result = runReport(def({ range: '24m', groupBy: 'quarter' }));
    expect(result.rows.length).toBeGreaterThanOrEqual(8);
    expect(result.rows.length).toBeLessThanOrEqual(9);
    for (const row of result.rows) {
      expect(new Date(row.period).getUTCMonth() % 3).toBe(0);
    }
  });

  it('is deterministic', () => {
    expect(runReport(def({ metric: 'arpu' }))).toEqual(runReport(def({ metric: 'arpu' })));
  });

  const additive = (Object.keys(REPORT_METRICS) as ReportMetric[]).filter((m) => REPORT_METRICS[m].additive);

  it.each(additive)('plan breakdown of %s adds up to the total', (metric) => {
    const result = runReport(def({ metric, breakdown: 'plan' }));
    expect(result.series).toEqual(['Starter', 'Growth', 'Scale', 'Enterprise']);
    for (const row of result.rows) {
      const sum = row.values.reduce((a, b) => a + b, 0);
      expect(Math.abs(sum - row.total)).toBeLessThanOrEqual(row.values.length); // per-value rounding
    }
  });

  it('uses the latest value as headline for stock metrics and the sum for flows', () => {
    const mrr = runReport(def({ metric: 'mrr' }));
    expect(mrr.headline).toBe(mrr.rows.at(-1)!.total);

    const newMrr = runReport(def({ metric: 'newMrr' }));
    const sum = newMrr.rows.reduce((a, r) => a + r.total, 0);
    expect(Math.abs(newMrr.headline - sum)).toBeLessThanOrEqual(newMrr.rows.length);
  });

  it('keeps churn rates in a plausible range', () => {
    const result = runReport(def({ metric: 'churnRate', breakdown: 'plan' }));
    for (const row of result.rows) {
      for (const v of row.values) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(15);
      }
    }
  });

  it('reports the change of a rate in percentage points', () => {
    const churn = runReport(def({ metric: 'churnRate', range: '12m' }));
    const start = churn.rows[0].total;
    const end = churn.rows.at(-1)!.total;
    expect(churn.change).toBeCloseTo(end - start, 2);
  });
});
