import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PlanId } from '../../../core/models/plan';
import { Icon } from '../../../shared/ui/icon';
import { fmt } from '../../../shared/utils/format';
import { BillingCycle, PlanOffer } from '../data-access/billing.models';

@Component({
  selector: 'app-plan-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  host: { class: 'grid gap-4 md:grid-cols-2 xl:grid-cols-4' },
  template: `
    @for (plan of plans(); track plan.id) {
      <div
        class="relative flex flex-col rounded-xl border p-5"
        [class]="plan.highlighted ? 'border-accent ring-1 ring-accent' : 'border-line'"
      >
        @if (plan.highlighted) {
          <span class="badge absolute -top-2.5 left-5 bg-accent text-accent-ink">Most popular</span>
        }
        <h3 class="text-base font-semibold">{{ plan.name }}</h3>
        <p class="mt-1 min-h-10 text-sm text-muted">{{ plan.description }}</p>
        <p class="mt-4">
          @if (plan.custom) {
            <span class="text-3xl font-semibold tracking-tight">Custom</span>
          } @else {
            <span class="text-3xl font-semibold tracking-tight">{{ price(plan) }}</span>
            <span class="text-sm text-muted">/ month</span>
          }
        </p>
        <p class="mt-1 h-4 text-xs text-muted">
          @if (!plan.custom && cycle() === 'yearly') {
            Billed {{ yearlyTotal(plan) }} yearly
          }
        </p>
        <ul class="mt-5 flex-1 space-y-2.5 text-sm">
          @for (f of plan.features; track f) {
            <li class="flex gap-2">
              <app-icon name="check" [size]="16" class="mt-0.5 text-accent" />
              <span class="text-ink-2">{{ f }}</span>
            </li>
          }
        </ul>
        @if (plan.id === current() && cycle() === currentCycle()) {
          <button type="button" class="btn-secondary mt-6 w-full" disabled>Current plan</button>
        } @else if (plan.custom) {
          <a href="mailto:sales@providentia.app" class="btn-secondary mt-6 w-full">Contact sales</a>
        } @else if (canChoose()) {
          <button
            type="button"
            class="mt-6 w-full"
            [class]="plan.highlighted ? 'btn-primary' : 'btn-secondary'"
            (click)="choose.emit(plan.id)"
          >
            {{ plan.id === current() ? 'Switch to ' + cycle() : 'Choose ' + plan.name }}
          </button>
        }
      </div>
    }
  `,
})
export class PlanGrid {
  readonly plans = input.required<PlanOffer[]>();
  readonly cycle = input.required<BillingCycle>();
  readonly current = input<PlanId>();
  readonly currentCycle = input<BillingCycle>();
  /** False for roles that may not change the plan: the choose buttons are not shown. */
  readonly canChoose = input(true);
  readonly choose = output<PlanId>();

  protected price(plan: PlanOffer): string {
    return fmt.currency(this.cycle() === 'monthly' ? plan.monthly : plan.yearly);
  }

  protected yearlyTotal(plan: PlanOffer): string {
    return fmt.currency(plan.yearly * 12);
  }
}
