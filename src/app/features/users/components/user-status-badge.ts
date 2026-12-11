import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon, IconName } from '../../../shared/ui/icon';
import { USER_STATUS_LABELS, UserStatus } from '../data-access/users.models';

const STYLE: Record<UserStatus, { cls: string; icon: IconName }> = {
  active: { cls: 'bg-good-soft text-good', icon: 'circle-check' },
  trialing: { cls: 'bg-info-soft text-info', icon: 'clock' },
  past_due: { cls: 'bg-warn-soft text-warn', icon: 'circle-alert' },
  churned: { cls: 'bg-surface-2 text-muted', icon: 'circle-x' },
};

/** Status is always icon + label, never color alone. */
@Component({
  selector: 'app-user-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <span class="badge" [class]="style().cls">
      <app-icon [name]="style().icon" [size]="12" [strokeWidth]="2.5" />
      {{ label() }}
    </span>
  `,
})
export class UserStatusBadge {
  readonly status = input.required<UserStatus>();
  protected readonly style = computed(() => STYLE[this.status()]);
  protected readonly label = computed(() => USER_STATUS_LABELS[this.status()]);
}
