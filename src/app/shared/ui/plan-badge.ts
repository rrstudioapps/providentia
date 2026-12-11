import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PLANS, PlanId } from '../../core/models/plan';

const STYLES: Record<PlanId, string> = {
  starter: 'bg-surface-2 text-ink-2',
  growth: 'bg-info-soft text-info',
  scale: 'bg-accent-soft text-accent',
  enterprise: 'bg-ink text-surface',
};

@Component({
  selector: 'app-plan-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="style()">{{ name() }}</span>`,
})
export class PlanBadge {
  readonly plan = input.required<PlanId>();
  protected readonly name = computed(() => PLANS[this.plan()].name);
  protected readonly style = computed(() => STYLES[this.plan()]);
}
