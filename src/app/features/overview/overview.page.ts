import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { errorMessage } from '../../core/api/api-error';
import { Icon, IconName } from '../../shared/ui/icon';
import { DeltaUnit, KpiCard } from '../../shared/ui/kpi-card';
import { PageHeader } from '../../shared/ui/page-header';
import { SegmentOption, Segmented } from '../../shared/ui/segmented';
import { downloadCsv } from '../../shared/utils/csv';
import { fmt } from '../../shared/utils/format';
import { ActiveUsersChart } from './components/active-users-chart';
import { CohortHeatmap } from './components/cohort-heatmap';
import { MovementsChart } from './components/movements-chart';
import { MrrChart } from './components/mrr-chart';
import { PlanBreakdown } from './components/plan-breakdown';
import { RecentSignups } from './components/recent-signups';
import { OverviewApi } from './data-access/overview.api';
import { Kpi, KpiId, OverviewData, OverviewRange } from './data-access/overview.models';
import { LoadError } from '../../shared/ui/load-error';

const KPI_META: Record<
  KpiId,
  { icon: IconName; format: (v: number) => string; positiveIsGood: boolean; caption: string; deltaUnit?: DeltaUnit }
> = {
  mrr: { icon: 'dollar-sign', format: fmt.currency, positiveIsGood: true, caption: 'vs last month' },
  activeUsers: { icon: 'activity', format: fmt.number, positiveIsGood: true, caption: 'vs previous 30 days' },
  churnRate: { icon: 'trending-down', format: (v) => fmt.percent(v, 2), positiveIsGood: false, caption: 'vs last month', deltaUnit: 'points' },
  arpu: { icon: 'user', format: fmt.currencyCents, positiveIsGood: true, caption: 'vs last month' },
};

@Component({
  selector: 'app-overview-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeader,
    Segmented,
    Icon,
    KpiCard,
    MrrChart,
    MovementsChart,
    ActiveUsersChart,
    PlanBreakdown,
    CohortHeatmap,
    RecentSignups, LoadError],
  template: `
    <app-page-header title="Overview" description="Revenue, retention and engagement across your customer base.">
      <app-segmented [options]="ranges" [(value)]="range" aria-label="Date range" />
      <button type="button" class="btn-secondary" (click)="exportCsv()" [disabled]="!data()" aria-label="Export CSV">
        <app-icon name="download" [size]="16" />
        <span class="hidden sm:inline">Export</span>
      </button>
    </app-page-header>

    @if (overview.error(); as err) {
      <app-load-error class="mb-6 block" [message]="message(err)" (retry)="overview.reload()" />
    }

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
      @if (kpis(); as list) {
        @for (kpi of list; track kpi.id) {
          <app-kpi-card
            [label]="kpi.label"
            [value]="kpi.formatted"
            [delta]="kpi.delta"
            [caption]="kpi.caption"
            [icon]="kpi.icon"
            [positiveIsGood]="kpi.positiveIsGood"
            [deltaUnit]="kpi.deltaUnit ?? 'percent'"
            [spark]="kpi.spark"
          />
        }
      } @else {
        @for (i of [1, 2, 3, 4]; track i) {
          <div class="card h-[150px] animate-pulse bg-surface-2/50"></div>
        }
      }
    </section>

    <section class="mt-4 grid gap-4 xl:grid-cols-3">
      <div class="card xl:col-span-2">
        <div class="card-header">
          <div>
            <h2 class="card-title">MRR growth</h2>
            <p class="text-xs text-muted">Monthly recurring revenue at month end</p>
          </div>
          @if (mrrGrowth(); as g) {
            <span class="badge bg-good-soft text-good">{{ g }} in period</span>
          }
        </div>
        <div class="p-4"><app-mrr-chart [data]="data()?.mrr" /></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Revenue by plan</h2>
            <p class="text-xs text-muted">Share of current MRR</p>
          </div>
        </div>
        <div class="p-5"><app-plan-breakdown [data]="data()?.plans" /></div>
      </div>
    </section>

    <section class="mt-4 grid gap-4 xl:grid-cols-3">
      <div class="card flex flex-col xl:col-span-2">
        <div class="card-header">
          <div>
            <h2 class="card-title">Active users</h2>
            <p class="text-xs text-muted">
              {{ data()?.activeUsersGranularity === 'week' ? 'Weekly averages' : 'Daily' }} · unique users who performed a tracked event
            </p>
          </div>
        </div>
        <div class="flex-1 p-4"><app-active-users-chart [data]="data()?.activeUsers" /></div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Latest subscriptions</h2>
          <span class="flex items-center gap-1.5 text-xs text-muted">
            <span class="size-1.5 animate-pulse rounded-full bg-good"></span> Live
          </span>
        </div>
        <app-recent-signups [data]="data()?.recentSignups" />
      </div>
    </section>

    <section class="mt-4 grid gap-4 xl:grid-cols-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">MRR movements</h2>
            <p class="text-xs text-muted">What drove revenue up or down each month</p>
          </div>
        </div>
        <div class="p-4"><app-movements-chart [data]="data()?.movements" /></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Cohort retention</h2>
            <p class="text-xs text-muted">% of customers still subscribed, by signup month</p>
          </div>
        </div>
        <div class="p-4"><app-cohort-heatmap [data]="data()?.cohorts" /></div>
      </div>
    </section>
  `,
})
export class OverviewPage {
  private readonly api = inject(OverviewApi);

  protected readonly ranges: SegmentOption<OverviewRange>[] = [
    { value: '3m', label: '3M' },
    { value: '6m', label: '6M' },
    { value: '12m', label: '12M' },
    { value: '24m', label: '24M' },
  ];
  protected readonly range = signal<OverviewRange>('12m');

  protected readonly overview = rxResource({
    params: () => this.range(),
    stream: ({ params }) => this.api.getOverview(params),
  });

  /** Keeps showing the previous data while a new range loads (no flicker). */
  protected readonly data = linkedSignal<OverviewData | undefined, OverviewData | undefined>({
    source: () => (this.overview.hasValue() ? this.overview.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected readonly kpis = computed(() =>
    this.data()?.kpis.map((k: Kpi) => ({ ...k, ...KPI_META[k.id], formatted: KPI_META[k.id].format(k.value) })),
  );

  protected readonly mrrGrowth = computed(() => {
    const mrr = this.data()?.mrr;
    if (!mrr?.length) return null;
    return fmt.signedPercent(((mrr.at(-1)!.mrr - mrr[0].mrr) / mrr[0].mrr) * 100);
  });

  protected readonly message = errorMessage;

  protected exportCsv(): void {
    const data = this.data();
    if (!data) return;
    downloadCsv(
      `providentia-mrr-${this.range()}.csv`,
      data.mrr.map((p, i) => ({
        month: p.month,
        mrr: p.mrr,
        customers: p.customers,
        new_mrr: data.movements[i].newBusiness,
        expansion_mrr: data.movements[i].expansion,
        contraction_mrr: data.movements[i].contraction,
        churned_mrr: data.movements[i].churned,
      })),
    );
  }
}
