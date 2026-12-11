import { fmt } from '../../shared/utils/format';
import { MetricFormat, ReportGrouping } from './data-access/reports.models';

/** Formats a metric value for tables and tooltips. */
export function formatMetric(format: MetricFormat, value: number): string {
  switch (format) {
    case 'currency':
      return Math.abs(value) < 1000 && !Number.isInteger(value) ? fmt.currencyCents(value) : fmt.currency(value);
    case 'percent':
      return fmt.percent(value, 2);
    default:
      return fmt.number(value);
  }
}

/** Shorter variant for chart axes. */
export function formatMetricCompact(format: MetricFormat, value: number): string {
  switch (format) {
    case 'currency':
      return fmt.currencyCompact(value);
    case 'percent':
      return fmt.percent(value, 1);
    default:
      return fmt.numberCompact(value);
  }
}

/** "Mar 26" for months, "Q1 2026" for quarters. */
export function periodLabel(groupBy: ReportGrouping, iso: string): string {
  if (groupBy === 'month') return fmt.month(iso);
  const date = new Date(iso);
  return `Q${Math.floor(date.getUTCMonth() / 3) + 1} ${date.getUTCFullYear()}`;
}
