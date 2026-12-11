import { formatMetric, formatMetricCompact, periodLabel } from './report-format';

describe('report formatting', () => {
  it('formats metric values by kind', () => {
    expect(formatMetric('currency', 183227)).toBe('$183,227');
    expect(formatMetric('currency', 276.42)).toBe('$276.42');
    expect(formatMetric('number', 1204)).toBe('1,204');
    expect(formatMetric('percent', 2.456)).toBe('2.46%');
    expect(formatMetricCompact('currency', 183227)).toBe('$183.2K');
  });

  it('labels quarters', () => {
    expect(periodLabel('quarter', '2026-01-01')).toBe('Q1 2026');
    expect(periodLabel('quarter', '2025-10-01')).toBe('Q4 2025');
  });
});
