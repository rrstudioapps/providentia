import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { REPORT_METRICS, ReportResult } from '../data-access/reports.models';
import { formatMetric, formatMetricCompact, periodLabel } from '../report-format';

/**
 * Renders any report result. Additive metrics broken down by plan are stacked
 * (the stack height is the total); ratios such as ARPU or churn are drawn side by side.
 */
@Component({
  selector: 'app-report-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  template: `<app-chart [options]="options()" height="340px" [label]="label()" />`,
})
export class ReportChart {
  private readonly chartTheme = inject(ChartThemeService);
  readonly result = input<ReportResult>();

  protected readonly label = computed(() => {
    const result = this.result();
    if (!result) return 'Report chart';
    const { metric, breakdown, groupBy } = result.definition;
    return `${REPORT_METRICS[metric].label} by ${groupBy}${breakdown === 'plan' ? ', split by plan' : ''}`;
  });

  protected readonly options = computed(() => {
    const result = this.result();
    if (!result) return null;
    const p = this.chartTheme.palette();
    const { metric, chart, groupBy } = result.definition;
    const info = REPORT_METRICS[metric];
    const multi = result.series.length > 1;
    const stacked = multi && info.additive;
    const lastIndex = result.series.length - 1;

    const series = result.series.map((name, i) => {
      const color = p.series[i];
      const data = result.rows.map((r) => r.values[i]);
      if (chart === 'bar') {
        return {
          name,
          type: 'bar',
          data,
          stack: stacked ? 'total' : undefined,
          itemStyle: {
            color,
            borderRadius: !stacked || i === lastIndex ? [4, 4, 0, 0] : 0,
            borderColor: stacked ? p.surface : undefined,
            borderWidth: stacked ? 1 : 0,
          },
          emphasis: { focus: 'series' },
        };
      }
      return {
        name,
        type: 'line',
        data,
        stack: stacked ? 'total' : undefined,
        lineStyle: { color, width: 2 },
        itemStyle: { color },
        areaStyle: stacked ? { color, opacity: 0.18 } : multi ? undefined : { color, opacity: 0.12 },
        emphasis: { focus: 'series' },
      };
    });

    return {
      legend: multi ? { type: 'scroll', top: 0, left: 0, right: 0 } : { show: false },
      grid: { top: multi ? 40 : 16 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: chart === 'bar' ? 'shadow' : 'line' },
        valueFormatter: (v: number) => formatMetric(info.format, v),
      },
      xAxis: {
        type: 'category',
        boundaryGap: chart === 'bar',
        data: result.rows.map((r) => periodLabel(groupBy, r.period)),
      },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: (v: number) => formatMetricCompact(info.format, v) },
      },
      series,
    };
  });
}
