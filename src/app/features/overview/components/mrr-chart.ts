import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { fmt } from '../../../shared/utils/format';
import { MrrPoint } from '../data-access/overview.models';

@Component({
  selector: 'app-mrr-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  template: `<app-chart [options]="options()" height="300px" label="Monthly recurring revenue over time" />`,
})
export class MrrChart {
  private readonly chartTheme = inject(ChartThemeService);
  readonly data = input<MrrPoint[]>();

  protected readonly options = computed(() => {
    const data = this.data();
    if (!data) return null;
    const color = this.chartTheme.palette().series[0];
    return {
      tooltip: {
        trigger: 'axis',
        valueFormatter: (v: number) => fmt.currency(v),
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map((p) => fmt.month(p.month)),
      },
      yAxis: {
        type: 'value',
        axisLabel: { formatter: (v: number) => fmt.currencyCompact(v) },
      },
      series: [
        {
          name: 'MRR',
          type: 'line',
          data: data.map((p) => p.mrr),
          lineStyle: { color, width: 2 },
          itemStyle: { color },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: color + '33' },
                { offset: 1, color: color + '00' },
              ],
            },
          },
        },
      ],
    };
  });
}
