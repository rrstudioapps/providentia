import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { fmt } from '../../../shared/utils/format';
import { MrrMovement } from '../data-access/overview.models';

/** Gains stack above zero, losses below; the line shows net new MRR. */
@Component({
  selector: 'app-movements-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  template: `<app-chart [options]="options()" height="300px" label="MRR movements by month: new, expansion, contraction and churn" />`,
})
export class MovementsChart {
  private readonly chartTheme = inject(ChartThemeService);
  readonly data = input<MrrMovement[]>();

  protected readonly options = computed(() => {
    const data = this.data();
    if (!data) return null;
    const p = this.chartTheme.palette();
    const bar = (name: string, key: keyof MrrMovement, color: string, radius: number[]) => ({
      name,
      type: 'bar',
      stack: 'mrr',
      data: data.map((m) => m[key]),
      itemStyle: { color, borderRadius: radius, borderColor: p.surface, borderWidth: 1 },
      emphasis: { focus: 'series' },
    });
    return {
      legend: { type: 'scroll', top: 0, left: 0, right: 0 },
      grid: { top: 40 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (v: number) => fmt.currency(v),
      },
      xAxis: { type: 'category', data: data.map((m) => fmt.month(m.month)) },
      yAxis: { type: 'value', axisLabel: { formatter: (v: number) => fmt.currencyCompact(v) } },
      series: [
        bar('New', 'newBusiness', p.series[0], [0, 0, 0, 0]),
        bar('Expansion', 'expansion', p.series[2], [4, 4, 0, 0]),
        bar('Contraction', 'contraction', p.series[1], [0, 0, 0, 0]),
        bar('Churned', 'churned', p.series[7], [0, 0, 4, 4]),
        {
          name: 'Net new',
          type: 'line',
          data: data.map((m) => m.newBusiness + m.expansion + m.contraction + m.churned),
          lineStyle: { color: p.ink, width: 2 },
          itemStyle: { color: p.ink },
          showSymbol: true,
          symbolSize: 6,
          z: 10,
        },
      ],
    };
  });
}
