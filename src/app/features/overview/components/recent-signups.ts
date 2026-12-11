import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PLANS } from '../../../core/models/plan';
import { PlanBadge } from '../../../shared/ui/plan-badge';
import { fmt } from '../../../shared/utils/format';
import { RecentSignup } from '../data-access/overview.models';

@Component({
  selector: 'app-recent-signups',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlanBadge],
  template: `
    @if (data(); as rows) {
      <ul class="divide-y divide-line">
        @for (row of rows; track row.id) {
          <li class="flex items-center gap-3 px-5 py-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-semibold text-ink-2">
              {{ row.company.slice(0, 2).toUpperCase() }}
            </span>
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ row.company }}</p>
              <p class="truncate text-xs text-muted">{{ row.contact }} · {{ relative(row.at) }}</p>
            </div>
            <div class="text-right">
              <p class="tabular text-sm font-medium">+{{ currency(row.mrr) }}</p>
              <app-plan-badge [plan]="row.plan" />
            </div>
          </li>
        }
      </ul>
    } @else {
      <div class="space-y-3 p-5">
        @for (i of [1, 2, 3, 4, 5]; track i) {
          <div class="h-10 animate-pulse rounded-lg bg-surface-2"></div>
        }
      </div>
    }
  `,
})
export class RecentSignups {
  readonly data = input<RecentSignup[]>();
  protected readonly plans = PLANS;
  protected readonly relative = fmt.relative;
  protected readonly currency = fmt.currency;
}
