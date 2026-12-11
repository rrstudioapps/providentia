import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon, IconName } from '../../../shared/ui/icon';
import { InvoiceStatus } from '../data-access/billing.models';

const STYLE: Record<InvoiceStatus, { label: string; cls: string; icon: IconName }> = {
  paid: { label: 'Paid', cls: 'bg-good-soft text-good', icon: 'circle-check' },
  open: { label: 'Open', cls: 'bg-info-soft text-info', icon: 'clock' },
  failed: { label: 'Failed', cls: 'bg-bad-soft text-bad', icon: 'circle-x' },
  refunded: { label: 'Refunded', cls: 'bg-surface-2 text-muted', icon: 'arrow-down-right' },
};

@Component({
  selector: 'app-invoice-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <span class="badge" [class]="style().cls">
      <app-icon [name]="style().icon" [size]="12" [strokeWidth]="2.5" /> {{ style().label }}
    </span>
  `,
})
export class InvoiceStatusBadge {
  readonly status = input.required<InvoiceStatus>();
  protected readonly style = computed(() => STYLE[this.status()]);
}
