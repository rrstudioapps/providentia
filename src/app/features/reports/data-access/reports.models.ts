export type ReportMetric = 'mrr' | 'netNewMrr' | 'newMrr' | 'churnedMrr' | 'customers' | 'arpu' | 'churnRate';
export type ReportGrouping = 'month' | 'quarter';
export type ReportRange = '6m' | '12m' | '24m';
export type ReportBreakdown = 'none' | 'plan';
export type ReportChartType = 'line' | 'bar';

/** Everything needed to compute a report. Saved reports store exactly this. */
export interface ReportDefinition {
  metric: ReportMetric;
  groupBy: ReportGrouping;
  range: ReportRange;
  breakdown: ReportBreakdown;
  chart: ReportChartType;
}

export interface SavedReport {
  id: string;
  name: string;
  definition: ReportDefinition;
  updatedAt: string;
}

export interface SaveReportRequest {
  /** Omit to create a new report. */
  id?: string;
  name: string;
  definition: ReportDefinition;
}

export interface ReportRow {
  /** First day of the period, ISO date. */
  period: string;
  /** One value per entry of ReportResult.series. */
  values: number[];
  /** Value for all plans together (equals values[0] without breakdown). */
  total: number;
}

export interface ReportResult {
  definition: ReportDefinition;
  /** Series names: ['Total'] or one per plan. */
  series: string[];
  rows: ReportRow[];
  /** Headline over the whole range (sum, average or latest value depending on the metric). */
  headline: number;
  /** Change between the first and last period: %, or percentage points for `percent` metrics (churn). */
  change: number;
}

export type MetricFormat = 'currency' | 'number' | 'percent';

export interface MetricInfo {
  label: string;
  description: string;
  format: MetricFormat;
  /** How months roll up into a quarter, and how the headline is computed. */
  aggregation: 'last' | 'sum' | 'avg';
  /** Additive metrics can be stacked when broken down by plan. */
  additive: boolean;
  /** Whether an increase is good news (drives the change badge color). */
  positiveIsGood: boolean;
}

export const REPORT_METRICS: Record<ReportMetric, MetricInfo> = {
  mrr: { label: 'MRR', description: 'Monthly recurring revenue at period end', format: 'currency', aggregation: 'last', additive: true, positiveIsGood: true },
  netNewMrr: { label: 'Net new MRR', description: 'New + expansion − contraction − churn', format: 'currency', aggregation: 'sum', additive: true, positiveIsGood: true },
  newMrr: { label: 'New MRR', description: 'Revenue from new subscriptions', format: 'currency', aggregation: 'sum', additive: true, positiveIsGood: true },
  churnedMrr: { label: 'Churned MRR', description: 'Revenue lost to cancellations', format: 'currency', aggregation: 'sum', additive: true, positiveIsGood: false },
  customers: { label: 'Customers', description: 'Paying accounts at period end', format: 'number', aggregation: 'last', additive: true, positiveIsGood: true },
  arpu: { label: 'ARPU', description: 'Average revenue per customer', format: 'currency', aggregation: 'last', additive: false, positiveIsGood: true },
  churnRate: { label: 'Customer churn', description: 'Average monthly % of customers who cancel', format: 'percent', aggregation: 'avg', additive: false, positiveIsGood: false },
};

export const DEFAULT_REPORT: ReportDefinition = {
  metric: 'mrr',
  groupBy: 'month',
  range: '12m',
  breakdown: 'none',
  chart: 'line',
};
