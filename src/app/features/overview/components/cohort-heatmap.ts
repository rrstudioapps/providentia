import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ThemeService } from '../../../core/theme/theme.service';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { fmt } from '../../../shared/utils/format';
import { Cohort } from '../data-access/overview.models';

/**
 * Classic cohort triangle: rows = signup month, columns = months since signup.
 * The first column shows the cohort size (month 0 is always 100%), and the color scale spans only
 * the later months, so small differences in retention stay visible.
 */
@Component({
  selector: 'app-cohort-heatmap',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  template: `<app-chart [options]="options()" height="320px" label="Customer retention by signup cohort" />`,
})
export class CohortHeatmap {
  private readonly chartTheme = inject(ChartThemeService);
  private readonly theme = inject(ThemeService);
  readonly data = input<Cohort[]>();

  protected readonly options = computed(() => {
    const cohorts = this.data();
    if (!cohorts) return null;
    const p = this.chartTheme.palette();
    const dark = this.theme.isDark();
    const maxLen = Math.max(...cohorts.map((c) => c.retention.length));
    const columns = ['Size', ...Array.from({ length: maxLen - 1 }, (_, i) => `M${i + 1}`)];
    const rows = cohorts.map((c) => fmt.month(c.month));
    // Stretch the color scale over the actual range of months 1+ for more contrast.
    const later = cohorts.flatMap((c) => c.retention.slice(1));
    const min = later.length ? Math.floor(Math.min(...later)) - 1 : 0;
    const max = later.length ? Math.ceil(Math.max(...later)) : 100;

    const sizes = cohorts.map((c, y) => ({ value: [0, y, c.customers] }));
    const cells = cohorts.flatMap((c, y) =>
      c.retention.slice(1).map((value, i) => {
        const x = i + 1;
        // The ramp runs light→dark in light mode and dark→light in dark mode;
        // pick the label ink that stays readable on each cell.
        const t = (value - min) / (max - min || 1);
        const darkCell = dark ? t < 0.6 : t > 0.55;
        return {
          value: [x, y, value],
          label: { color: darkCell ? '#ffffff' : '#0b0d12' },
        };
      }),
    );

    return {
      grid: { top: 8, left: 8, right: 8, bottom: 8, outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const },
      tooltip: {
        formatter: (params: { value: [number, number, number] }) => {
          const [x, y, v] = params.value;
          const head = `<b>${rows[y]}</b> cohort · ${cohorts[y].customers} customers`;
          return x === 0 ? head : `${head}<br/>Month ${x}: <b>${fmt.percent(v)}</b> retained`;
        },
      },
      xAxis: {
        type: 'category',
        data: columns,
        position: 'top',
        splitLine: { show: false },
        axisLine: { show: false },
      },
      yAxis: {
        type: 'category',
        data: rows,
        inverse: true,
        splitLine: { show: false },
        axisLine: { show: false },
      },
      // ECharts needs a visualMap for every heatmap series: the retention cells use the ramp,
      // the size column a single neutral color.
      visualMap: [
        { show: false, seriesIndex: 0, min, max, inRange: { color: [...p.sequential.slice(1)] } },
        { show: false, seriesIndex: 1, min: 0, max: Math.max(...cohorts.map((c) => c.customers), 1), inRange: { color: [p.grid, p.grid] } },
      ],
      series: [
        {
          type: 'heatmap',
          data: cells,
          label: { show: true, fontSize: 10, formatter: (c: { value: number[] }) => `${Math.round(c.value[2])}%` },
          itemStyle: { borderColor: p.surface, borderWidth: 2, borderRadius: 4 },
          emphasis: { itemStyle: { borderColor: p.ink, borderWidth: 1 } },
        },
        {
          type: 'heatmap',
          data: sizes,
          label: { show: true, fontSize: 10, color: p.ink2, formatter: (c: { value: number[] }) => fmt.number(c.value[2]) },
          itemStyle: { borderColor: p.surface, borderWidth: 2, borderRadius: 4 },
          emphasis: { itemStyle: { borderColor: p.ink, borderWidth: 1 } },
        },
      ],
    };
  });
}
