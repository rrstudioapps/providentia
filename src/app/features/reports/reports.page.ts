import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FormField, FormRoot, form, maxLength, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/api/api-error';
import { AccessService } from '../../core/auth/access.service';
import { Dialog } from '../../shared/ui/dialog';
import { FieldError } from '../../shared/ui/field-error';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { SegmentOption, Segmented } from '../../shared/ui/segmented';
import { ToastService } from '../../shared/ui/toast.service';
import { downloadCsv } from '../../shared/utils/csv';
import { fmt } from '../../shared/utils/format';
import { ReportChart } from './components/report-chart';
import { ReportsApi } from './data-access/reports.api';
import {
  DEFAULT_REPORT,
  REPORT_METRICS,
  ReportBreakdown,
  ReportChartType,
  ReportDefinition,
  ReportGrouping,
  ReportMetric,
  ReportRange,
  ReportResult,
  SavedReport,
} from './data-access/reports.models';
import { formatMetric, periodLabel } from './report-format';
import { LoadError } from '../../shared/ui/load-error';

const HEADLINE_LABEL = { last: 'Latest', sum: 'Total in range', avg: 'Average in range' } as const;

const sameDefinition = (a: ReportDefinition, b: ReportDefinition) =>
  (Object.keys(a) as (keyof ReportDefinition)[]).every((k) => a[k] === b[k]);

@Component({
  selector: 'app-reports-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Segmented, Icon, Dialog, FormField, FormRoot, FieldError, ReportChart, LoadError],
  template: `
    <app-page-header title="Reports" description="Build, save and export custom revenue reports.">
      <button type="button" class="btn-secondary" (click)="exportCsv()" [disabled]="!result()" aria-label="Export CSV">
        <app-icon name="download" [size]="16" />
        <span class="hidden sm:inline">Export CSV</span>
      </button>
      @if (!canWrite()) {
        <!-- Read-only roles can still open reports, change parameters and export. -->
      } @else if (active() && dirty()) {
        <button type="button" class="btn-secondary" (click)="openSave(true)">Save as new</button>
        <button type="button" class="btn-primary" (click)="saveChanges()" [disabled]="busy()">
          <app-icon name="save" [size]="16" />
          Save changes
        </button>
      } @else {
        <button type="button" class="btn-primary" (click)="openSave(!active())">
          <app-icon name="save" [size]="16" />
          {{ active() ? 'Rename' : 'Save report' }}
        </button>
      }
    </app-page-header>

    <div class="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside class="card self-start" aria-label="Saved reports">
        <div class="card-header">
          <h2 class="card-title">Saved reports</h2>
          <button type="button" class="btn-ghost -mr-2 h-8 px-2 text-xs" (click)="newReport()">
            <app-icon name="plus" [size]="14" />
            New
          </button>
        </div>
        @if (saved.hasValue()) {
          <ul class="p-2">
            @for (report of saved.value(); track report.id) {
              <li class="group relative">
                <button
                  type="button"
                  class="w-full cursor-pointer rounded-lg px-3 py-2.5 pr-10 text-left transition-colors"
                  [class]="report.id === activeId() ? 'bg-accent-soft' : 'hover:bg-surface-2'"
                  [attr.aria-current]="report.id === activeId() || null"
                  (click)="open(report)"
                >
                  <span class="block truncate text-sm font-medium" [class.text-accent]="report.id === activeId()">
                    {{ report.name }}
                  </span>
                  <span class="mt-0.5 block truncate text-xs text-muted">
                    {{ metricLabel(report.definition.metric) }} · {{ relative(report.updatedAt) }}
                  </span>
                </button>
                @if (canWrite()) {
                  <button
                    type="button"
                    class="btn-icon absolute top-1/2 right-1.5 size-8 -translate-y-1/2 text-muted opacity-100 hover:text-bad lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100"
                    [attr.aria-label]="'Delete ' + report.name"
                    (click)="pendingDelete.set(report)"
                  >
                    <app-icon name="trash" [size]="15" />
                  </button>
                }
              </li>
            } @empty {
              <li class="px-3 py-6 text-center text-sm text-muted">No saved reports yet.</li>
            }
          </ul>
        } @else {
          <div class="space-y-2 p-3">
            @for (i of [1, 2, 3]; track i) {
              <div class="h-12 animate-pulse rounded-lg bg-surface-2"></div>
            }
          </div>
        }
      </aside>

      <div class="min-w-0 space-y-4">
        <section class="card p-4 sm:p-5" aria-label="Report settings">
          <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div class="col-span-2 lg:col-span-4">
              <label class="label" for="metric">Metric</label>
              <select
                id="metric"
                class="input"
                [value]="definition().metric"
                (change)="patch({ metric: $any($event.target).value })"
              >
                @for (m of metrics; track m.value) {
                  <option [value]="m.value">{{ m.label }}</option>
                }
              </select>
            </div>
            <div>
              <span class="label" id="breakdown-label">Breakdown</span>
              <app-segmented
                class="lg:w-full lg:[&>button]:flex-1"
                aria-labelledby="breakdown-label"
                [options]="breakdowns"
                [value]="definition().breakdown"
                (valueChange)="patch({ breakdown: $event })"
              />
            </div>
            <div>
              <span class="label" id="group-label">Group by</span>
              <app-segmented
                class="lg:w-full lg:[&>button]:flex-1"
                aria-labelledby="group-label"
                [options]="groupings"
                [value]="definition().groupBy"
                (valueChange)="patch({ groupBy: $event })"
              />
            </div>
            <div>
              <span class="label" id="range-label">Range</span>
              <app-segmented
                class="lg:w-full lg:[&>button]:flex-1"
                aria-labelledby="range-label"
                [options]="ranges"
                [value]="definition().range"
                (valueChange)="patch({ range: $event })"
              />
            </div>
            <div>
              <span class="label" id="chart-label">Chart</span>
              <app-segmented
                class="lg:w-full lg:[&>button]:flex-1"
                aria-labelledby="chart-label"
                [options]="charts"
                [value]="definition().chart"
                (valueChange)="patch({ chart: $event })"
              />
            </div>
          </div>
          <p class="mt-3 text-xs text-muted">{{ metricInfo().description }}.</p>
        </section>

        @if (report.error(); as err) {
          <app-load-error [message]="message(err)" (retry)="report.reload()" />
        }

        <section class="grid gap-4 sm:grid-cols-3" aria-label="Summary">
          @if (summary(); as s) {
            <div class="card p-5">
              <p class="text-sm font-medium text-ink-2">{{ s.headlineLabel }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-tight">{{ s.headline }}</p>
            </div>
            <div class="card p-5">
              <p class="text-sm font-medium text-ink-2">Change over range</p>
              <p class="mt-2 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                {{ s.change }}
                @if (s.flat) {
                  <span class="badge bg-surface-2 text-ink-2">Stable</span>
                } @else {
                  <span class="badge" [class]="s.good ? 'bg-good-soft text-good' : 'bg-bad-soft text-bad'">
                    <app-icon [name]="s.up ? 'arrow-up-right' : 'arrow-down-right'" [size]="12" [strokeWidth]="2.5" />
                    {{ s.good ? 'Improving' : 'Declining' }}
                  </span>
                }
              </p>
            </div>
            <div class="card p-5">
              <p class="text-sm font-medium text-ink-2">Best {{ definition().groupBy }}</p>
              <p class="mt-2 text-2xl font-semibold tracking-tight">{{ s.best.value }}</p>
              <p class="mt-1 text-xs text-muted">{{ s.best.label }}</p>
            </div>
          } @else {
            @for (i of [1, 2, 3]; track i) {
              <div class="card h-[98px] animate-pulse bg-surface-2/50"></div>
            }
          }
        </section>

        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">{{ title() }}</h2>
              <p class="text-xs text-muted">{{ subtitle() }}</p>
            </div>
            @if (report.isLoading() && result()) {
              <span class="size-4 animate-spin rounded-full border-2 border-accent border-r-transparent" aria-label="Updating"></span>
            }
          </div>
          <div class="p-4"><app-report-chart [result]="result()" /></div>
        </section>

        @if (result(); as r) {
          <section class="card overflow-hidden">
            <div class="card-header">
              <h2 class="card-title">Data</h2>
              <span class="text-xs text-muted">{{ r.rows.length }} {{ r.definition.groupBy }}s</span>
            </div>
            <div class="overflow-x-auto">
              <table class="table tabular">
                <thead>
                  <tr>
                    <th scope="col">Period</th>
                    @if (r.series.length > 1) {
                      @for (name of r.series; track name) {
                        <th scope="col" class="text-right">{{ name }}</th>
                      }
                    }
                    <th scope="col" class="text-right">{{ r.series.length > 1 ? 'All plans' : metricInfo().label }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of r.rows; track row.period) {
                    <tr>
                      <td class="font-medium">{{ period(row.period) }}</td>
                      @if (r.series.length > 1) {
                        @for (v of row.values; track $index) {
                          <td class="text-right text-ink-2">{{ format(v) }}</td>
                        }
                      }
                      <td class="text-right font-medium">{{ format(row.total) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }
      </div>
    </div>

    @if (saveMode(); as mode) {
      <form [formRoot]="nameForm">
        <app-dialog [title]="mode === 'create' ? 'Save report' : 'Rename report'" (closed)="saveMode.set(null)">
          <label class="label" for="report-name">Report name</label>
          <input
            id="report-name"
            class="input"
            placeholder="e.g. Monthly board metrics"
            [formField]="nameForm.name"
            [attr.aria-invalid]="nameForm.name().touched() && nameForm.name().invalid()"
          />
          <app-field-error [field]="nameForm.name" />
          <ng-container dialog-actions>
            <button type="button" class="btn-ghost" (click)="saveMode.set(null)">Cancel</button>
            <button type="submit" class="btn-primary" [disabled]="nameForm().submitting()">
              {{ nameForm().submitting() ? 'Saving…' : 'Save' }}
            </button>
          </ng-container>
        </app-dialog>
      </form>
    }

    @if (pendingDelete(); as report) {
      <app-dialog title="Delete report?" (closed)="pendingDelete.set(null)">
        <b class="text-ink">{{ report.name }}</b> will be removed for everyone in your workspace. This can't be undone.
        <ng-container dialog-actions>
          <button type="button" class="btn-ghost" (click)="pendingDelete.set(null)">Cancel</button>
          <button type="button" class="btn-danger" (click)="remove(report)" [disabled]="busy()">
            {{ busy() ? 'Deleting…' : 'Delete report' }}
          </button>
        </ng-container>
      </app-dialog>
    }
  `,
})
export class ReportsPage {
  private readonly api = inject(ReportsApi);
  private readonly access = inject(AccessService);
  private readonly toast = inject(ToastService);

  protected readonly metrics = (Object.keys(REPORT_METRICS) as ReportMetric[]).map((value) => ({
    value,
    label: REPORT_METRICS[value].label,
  }));
  protected readonly breakdowns: SegmentOption<ReportBreakdown>[] = [
    { value: 'none', label: 'None' },
    { value: 'plan', label: 'By plan' },
  ];
  protected readonly groupings: SegmentOption<ReportGrouping>[] = [
    { value: 'month', label: 'Month' },
    { value: 'quarter', label: 'Quarter' },
  ];
  protected readonly ranges: SegmentOption<ReportRange>[] = [
    { value: '6m', label: '6M' },
    { value: '12m', label: '12M' },
    { value: '24m', label: '24M' },
  ];
  protected readonly charts: SegmentOption<ReportChartType>[] = [
    { value: 'line', label: 'Line' },
    { value: 'bar', label: 'Bar' },
  ];

  protected readonly definition = signal<ReportDefinition>(DEFAULT_REPORT);
  protected readonly activeId = signal<string | null>(null);
  protected readonly busy = signal(false);
  protected readonly saveMode = signal<'create' | 'rename' | null>(null);
  protected readonly pendingDelete = signal<SavedReport | null>(null);

  /** Saving, renaming and deleting reports needs `reports.write`; viewing and exporting does not. */
  protected readonly canWrite = computed(() => this.access.can('reports.write'));

  protected readonly saved = rxResource({ stream: () => this.api.listSaved() });

  protected readonly report = rxResource({
    params: () => this.definition(),
    stream: ({ params }) => this.api.run(params),
  });

  /** Keeps the previous result on screen while the next one loads. */
  protected readonly result = linkedSignal<ReportResult | undefined, ReportResult | undefined>({
    source: () => (this.report.hasValue() ? this.report.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });

  protected readonly active = computed(() =>
    this.saved.hasValue() ? (this.saved.value().find((r) => r.id === this.activeId()) ?? null) : null,
  );
  protected readonly dirty = computed(() => {
    const active = this.active();
    return !!active && !sameDefinition(active.definition, this.definition());
  });

  protected readonly metricInfo = computed(() => REPORT_METRICS[this.definition().metric]);
  protected readonly title = computed(() => this.active()?.name ?? 'Untitled report');
  protected readonly subtitle = computed(() => {
    const { breakdown, groupBy, range } = this.definition();
    const months = range.replace('m', '');
    return `${this.metricInfo().label} by ${groupBy}, last ${months} months${breakdown === 'plan' ? ', split by plan' : ''}`;
  });

  protected readonly summary = computed(() => {
    const r = this.result();
    if (!r) return null;
    const info = REPORT_METRICS[r.definition.metric];
    const points = info.format === 'percent';
    const best = r.rows.reduce((a, b) => ((info.positiveIsGood ? b.total > a.total : b.total < a.total) ? b : a));
    return {
      headlineLabel: HEADLINE_LABEL[info.aggregation],
      headline: formatMetric(info.format, r.headline),
      change: points ? fmt.signedPoints(r.change) : fmt.signedPercent(r.change),
      // "0.0%" / "0.00 pp" is neither good nor bad news
      flat: Number(Math.abs(r.change).toFixed(points ? 2 : 1)) === 0,
      up: r.change > 0,
      good: r.change > 0 === info.positiveIsGood,
      best: { value: formatMetric(info.format, best.total), label: periodLabel(r.definition.groupBy, best.period) },
    };
  });

  private readonly nameModel = signal({ name: '' });
  protected readonly nameForm = form(
    this.nameModel,
    (f) => {
      required(f.name, { message: 'Give the report a name' });
      maxLength(f.name, 60, { message: 'Keep it under 60 characters' });
    },
    {
      submission: {
        action: async (f) => {
          await this.persist(this.saveMode() === 'rename' ? this.activeId() : null, f().value().name);
          return undefined;
        },
      },
    },
  );

  protected readonly message = errorMessage;
  protected readonly relative = fmt.relative;
  protected readonly metricLabel = (m: ReportMetric) => REPORT_METRICS[m].label;
  protected readonly format = (v: number) => formatMetric(this.metricInfo().format, v);
  protected readonly period = (iso: string) => periodLabel(this.definition().groupBy, iso);

  protected patch(changes: Partial<ReportDefinition>): void {
    this.definition.update((d) => ({ ...d, ...changes }));
  }

  protected open(report: SavedReport): void {
    this.activeId.set(report.id);
    this.definition.set(report.definition);
  }

  protected newReport(): void {
    this.activeId.set(null);
    this.definition.set(DEFAULT_REPORT);
  }

  protected openSave(asNew: boolean): void {
    this.nameModel.set({ name: asNew ? '' : (this.active()?.name ?? '') });
    this.nameForm().reset();
    this.saveMode.set(asNew ? 'create' : 'rename');
  }

  protected saveChanges(): Promise<void> {
    const active = this.active();
    return active ? this.persist(active.id, active.name) : Promise.resolve();
  }

  protected async remove(report: SavedReport): Promise<void> {
    this.busy.set(true);
    try {
      await firstValueFrom(this.api.remove(report.id));
      this.saved.value.update((list = []) => list.filter((r) => r.id !== report.id));
      if (this.activeId() === report.id) this.activeId.set(null);
      this.pendingDelete.set(null);
      this.toast.success(`"${report.name}" deleted`);
    } catch (e) {
      this.toast.error(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }

  protected exportCsv(): void {
    const r = this.result();
    if (!r) return;
    const info = REPORT_METRICS[r.definition.metric];
    const slug = (this.active()?.name ?? info.label).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadCsv(
      `providentia-report-${slug}.csv`,
      r.rows.map((row) => ({
        period: row.period,
        ...(r.series.length > 1 ? Object.fromEntries(r.series.map((name, i) => [name.toLowerCase(), row.values[i]])) : {}),
        [r.series.length > 1 ? 'total' : r.definition.metric]: row.total,
      })),
    );
  }

  private async persist(id: string | null, name: string): Promise<void> {
    this.busy.set(true);
    try {
      const report = await firstValueFrom(
        this.api.save({ id: id ?? undefined, name, definition: this.definition() }),
      );
      this.saved.value.update((list = []) => [report, ...list.filter((r) => r.id !== report.id)]);
      this.activeId.set(report.id);
      this.saveMode.set(null);
      this.toast.success(id ? 'Report updated' : `"${report.name}" saved`);
    } catch (e) {
      this.toast.error(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
