import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { fmt } from '../../../shared/utils/format';
import { UsageMetric } from '../data-access/billing.models';

@Component({
  selector: 'app-usage-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-baseline justify-between gap-2 text-sm">
      <span class="font-medium">{{ metric().label }}</span>
      <span class="tabular text-muted">
        <span class="font-medium text-ink">{{ used() }}</span> / {{ limit() ?? 'Unlimited' }}
      </span>
    </div>
    <div
      class="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"
      role="progressbar"
      [attr.aria-label]="metric().label"
      [attr.aria-valuenow]="percent()"
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div class="h-full rounded-full transition-[width] duration-500" [class]="barClass()" [style.width.%]="percent()"></div>
    </div>
    <p class="mt-1.5 text-xs" [class]="percent() >= 90 ? 'text-bad' : percent() >= 75 ? 'text-warn' : 'text-muted'">
      @if (metric().limit === null) {
        Unlimited on your plan
      } @else {
        {{ percent() }}% used{{ percent() >= 75 ? ' — consider upgrading' : '' }}
      }
    </p>
  `,
})
export class UsageMeter {
  readonly metric = input.required<UsageMetric>();

  /** 0 when the limit is unlimited (null), so the bar stays empty and neutral. */
  protected readonly percent = computed(() => {
    const { used, limit } = this.metric();
    return limit ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  });
  protected readonly used = computed(() => fmt.numberCompact(this.metric().used));
  protected readonly limit = computed(() => {
    const limit = this.metric().limit;
    return limit === null ? null : fmt.numberCompact(limit);
  });
  protected readonly barClass = computed(() =>
    this.percent() >= 90 ? 'bg-bad' : this.percent() >= 75 ? 'bg-warn' : 'bg-accent',
  );
}
