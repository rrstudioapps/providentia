import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { fmt } from '../../../shared/utils/format';
import { ActiveUsersPoint } from '../data-access/overview.models';

@Component({
  selector: 'app-active-users-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  // Fills its container (at least 300px tall), so it can stretch to the height of the row.
  host: { class: 'block h-full min-h-[300px]' },
  template: `<app-chart [options]="options()" height="100%" class="h-full" label="Daily and weekly active users" />`,
})
export class ActiveUsersChart {
  private readonly chartTheme = inject(ChartThemeService);
  readonly data = input<ActiveUsersPoint[]>();

  protected readonly options = computed(() => {
    const data = this.data();
    if (!data) return null;
    const p = this.chartTheme.palette();
    return {
      legend: { top: 0, left: 0 },
      grid: { top: 40 },
      tooltip: { trigger: 'axis', valueFormatter: (v: number) => fmt.number(v) },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.map((d) => fmt.day(d.date)),
        // First and last labels align to the plot edges instead of overflowing on narrow screens.
        axisLabel: { hideOverlap: true, alignMinLabel: 'left', alignMaxLabel: 'right' },
      },
      yAxis: { type: 'value', axisLabel: { formatter: (v: number) => fmt.numberCompact(v) } },
      series: [
        {
          name: 'Weekly active',
          type: 'line',
          data: data.map((d) => d.wau),
          lineStyle: { color: p.series[6], width: 2 },
          itemStyle: { color: p.series[6] },
        },
        {
          name: 'Daily active',
          type: 'line',
          data: data.map((d) => d.dau),
          lineStyle: { color: p.series[0], width: 2 },
          itemStyle: { color: p.series[0] },
          areaStyle: { color: p.series[0] + '1a' },
        },
      ],
    };
  });
}
