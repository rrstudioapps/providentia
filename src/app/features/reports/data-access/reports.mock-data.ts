import { HISTORY_MONTHS, REVENUE_HISTORY } from '../../../core/mock/revenue-history';
import { PLAN_IDS, PLANS, PlanId } from '../../../core/models/plan';
import { REPORT_METRICS, ReportDefinition, ReportMetric, ReportResult, ReportRow, SavedReport } from './reports.models';

const RANGE_MONTHS = { '6m': 6, '12m': 12, '24m': 24 } as const;

const HISTORY = REVENUE_HISTORY;

/** Value of a metric for a set of plans over consecutive months. */
function metricValue(metric: ReportMetric, plans: PlanId[], from: number, to: number): number {
  const months = (plan: PlanId) => HISTORY[plan].slice(from, to);
  const last = (key: 'mrr' | 'customers') => plans.reduce((sum, p) => sum + HISTORY[p][to - 1][key], 0);
  const total = (key: 'newMrr' | 'churnedMrr' | 'netNewMrr') =>
    plans.reduce((sum, p) => sum + months(p).reduce((s, m) => s + m[key], 0), 0);

  switch (metric) {
    case 'mrr':
    case 'customers':
      return last(metric);
    case 'arpu':
      return last('mrr') / Math.max(1, last('customers'));
    case 'churnRate': {
      const rates = [];
      for (let i = from; i < to; i++) {
        const start = plans.reduce((s, p) => s + HISTORY[p][i].start, 0);
        const lost = plans.reduce((s, p) => s + HISTORY[p][i].lost, 0);
        rates.push(start ? (lost / start) * 100 : 0);
      }
      return rates.reduce((a, b) => a + b, 0) / rates.length;
    }
    default:
      return total(metric);
  }
}

function round(metric: ReportMetric, value: number): number {
  const digits = metric === 'arpu' || metric === 'churnRate' ? 2 : 0;
  return Number(value.toFixed(digits));
}

/** Splits the selected range into [from, to) month index windows, one per period. */
function periods({ range, groupBy }: ReportDefinition): { period: string; from: number; to: number }[] {
  const first = HISTORY_MONTHS - RANGE_MONTHS[range];
  const result: { period: string; from: number; to: number }[] = [];
  for (let i = first; i < HISTORY_MONTHS; i++) {
    const month = HISTORY.starter[i].month;
    const date = new Date(month);
    const key =
      groupBy === 'month'
        ? month
        : new Date(Date.UTC(date.getUTCFullYear(), Math.floor(date.getUTCMonth() / 3) * 3, 1)).toISOString().slice(0, 10);
    const current = result.at(-1);
    if (current?.period === key) current.to = i + 1;
    else result.push({ period: key, from: i, to: i + 1 });
  }
  return result;
}

export function runReport(definition: ReportDefinition): ReportResult {
  const { metric, breakdown } = definition;
  const groups: PlanId[][] = breakdown === 'plan' ? PLAN_IDS.map((p) => [p]) : [PLAN_IDS];

  const windows = periods(definition);
  const rows: ReportRow[] = windows.map(({ period, from, to }) => ({
    period,
    values: groups.map((plans) => round(metric, metricValue(metric, plans, from, to))),
    total: round(metric, metricValue(metric, PLAN_IDS, from, to)),
  }));

  const first = windows[0].from;
  const aggregation = REPORT_METRICS[metric].aggregation;
  const headline =
    aggregation === 'last'
      ? rows.at(-1)!.total
      : round(metric, metricValue(metric, PLAN_IDS, first, HISTORY_MONTHS));
  const start = rows[0].total;
  const end = rows.at(-1)!.total;

  return {
    definition,
    series: breakdown === 'plan' ? PLAN_IDS.map((p) => PLANS[p].name) : ['Total'],
    rows,
    headline,
    // A rate's change is a difference in percentage points (2.4% → 2.1% is −0.3 pp, not −12.5%).
    change:
      REPORT_METRICS[metric].format === 'percent'
        ? Number((end - start).toFixed(2))
        : start === 0
          ? 0
          : Number((((end - start) / Math.abs(start)) * 100).toFixed(1)),
  };
}

/** Reports shown the first time the page is opened. */
export function presetReports(): SavedReport[] {
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  return [
    {
      id: 'rpt_mrr_by_plan',
      name: 'MRR by plan',
      definition: { metric: 'mrr', groupBy: 'month', range: '12m', breakdown: 'plan', chart: 'bar' },
      updatedAt: daysAgo(2),
    },
    {
      id: 'rpt_quarterly_new',
      name: 'Quarterly new business',
      definition: { metric: 'newMrr', groupBy: 'quarter', range: '24m', breakdown: 'none', chart: 'bar' },
      updatedAt: daysAgo(9),
    },
    {
      id: 'rpt_churn_trend',
      name: 'Churn by plan',
      definition: { metric: 'churnRate', groupBy: 'month', range: '12m', breakdown: 'plan', chart: 'line' },
      updatedAt: daysAgo(23),
    },
  ];
}
