import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { PLANS } from '../../../core/models/plan';
import { Chart } from '../../../shared/charts/chart';
import { ChartThemeService } from '../../../shared/charts/chart-theme.service';
import { fmt } from '../../../shared/utils/format';
import { PlanBreakdown as PlanRow } from '../data-access/overview.models';

/** Donut + legend table: revenue share per plan. */
@Component({
  selector: 'app-plan-breakdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Chart],
  template: `
    <div class="relative">
      <app-chart [options]="options()" height="190px" label="MRR share by plan" />
      @if (total(); as t) {
        <div class="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p class="text-xs text-muted">Total MRR</p>
            <p class="text-lg font-semibold">{{ t }}</p>
          </div>
        </div>
      }
    </div>
    <ul class="mt-4 space-y-2.5">
      @for (row of rows(); track row.plan) {
        <li class="flex items-center gap-3 text-sm">
          <span class="size-2.5 shrink-0 rounded-sm" [style.background]="row.color"></span>
          <span class="flex-1 text-ink-2">{{ row.name }}</span>
          <span class="tabular text-muted">{{ row.customers }} accts</span>
          <span class="tabular w-20 text-right font-medium">{{ row.mrr }}</span>
        </li>
      }
    </ul>
  `,
})
export class PlanBreakdown {
  private readonly chartTheme = inject(ChartThemeService);
  readonly data = input<PlanRow[]>();

  protected readonly rows = computed(() => {
    const series = this.chartTheme.palette().series;
    return (this.data() ?? []).map((r, i) => ({
      plan: r.plan,
      name: PLANS[r.plan].name,
      customers: fmt.number(r.customers),
      mrr: fmt.currencyCompact(r.mrr),
      value: r.mrr,
      color: series[i],
    }));
  });

  protected readonly total = computed(() => {
    const data = this.data();
    return data ? fmt.currencyCompact(data.reduce((s, r) => s + r.mrr, 0)) : null;
  });

  protected readonly options = computed(() => {
    if (!this.data()) return null;
    const surface = this.chartTheme.palette().surface;
    return {
      tooltip: { trigger: 'item', valueFormatter: (v: number) => fmt.currency(v) },
      series: [
        {
          type: 'pie',
          radius: ['68%', '92%'],
          padAngle: 1,
          itemStyle: { borderRadius: 4, borderColor: surface, borderWidth: 2 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          data: this.rows().map((r) => ({ name: r.name, value: r.value, itemStyle: { color: r.color } })),
        },
      ],
    };
  });
}
