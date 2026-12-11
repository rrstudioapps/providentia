import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject, input, output } from '@angular/core';
import { Router } from '@angular/router';
import { AccessService } from '../../../core/auth/access.service';
import { ImpersonationService } from '../../../core/auth/impersonation.service';
import { PLANS } from '../../../core/models/plan';
import { Avatar } from '../../../shared/ui/avatar';
import { Icon } from '../../../shared/ui/icon';
import { PlanBadge } from '../../../shared/ui/plan-badge';
import { fmt } from '../../../shared/utils/format';
import { AppUser } from '../data-access/users.models';
import { UserStatusBadge } from './user-status-badge';

/** Slide-over panel with the details of one user. */
@Component({
  selector: 'app-user-drawer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Avatar, Icon, PlanBadge, UserStatusBadge],
  host: { '(document:keydown.escape)': 'onEscape()' },
  template: `
    <div class="fixed inset-0 z-50 bg-black/40" (click)="closed.emit()" aria-hidden="true"></div>
    <aside
      class="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-line bg-surface shadow-2xl"
      role="dialog"
      aria-modal="true"
      [attr.aria-label]="user().name"
    >
      <div class="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 class="text-sm font-semibold">Customer details</h2>
        <button type="button" class="btn-icon" (click)="closed.emit()" aria-label="Close">
          <app-icon name="x" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-5">
        <div class="flex items-center gap-4">
          <app-avatar [name]="user().name" [size]="56" />
          <div class="min-w-0">
            <p class="truncate text-lg font-semibold">{{ user().name }}</p>
            <p class="truncate text-sm text-muted">{{ user().email }}</p>
            <div class="mt-2 flex gap-2">
              <app-plan-badge [plan]="user().plan" />
              <app-user-status-badge [status]="user().status" />
            </div>
          </div>
        </div>

        <dl class="mt-6 grid grid-cols-2 gap-3">
          @for (stat of stats(); track stat.label) {
            <div class="rounded-lg border border-line p-3">
              <dt class="text-xs text-muted">{{ stat.label }}</dt>
              <dd class="tabular mt-1 text-base font-semibold">{{ stat.value }}</dd>
            </div>
          }
        </dl>

        <h3 class="mt-6 mb-3 text-xs font-semibold tracking-wide text-muted uppercase">Account</h3>
        <dl class="divide-y divide-line text-sm">
          @for (row of details(); track row.label) {
            <div class="flex justify-between gap-4 py-2.5">
              <dt class="text-muted">{{ row.label }}</dt>
              <dd class="text-right font-medium">{{ row.value }}</dd>
            </div>
          }
        </dl>
      </div>

      <div class="grid grid-cols-2 gap-2 border-t border-line p-4">
        @if (access.can('users.write')) {
          <button type="button" class="btn-secondary" (click)="edit.emit()">
            <app-icon name="settings" [size]="16" /> Edit
          </button>
        }
        @if (access.can('users.delete')) {
          <button type="button" class="btn-ghost text-bad hover:bg-bad-soft hover:text-bad" (click)="remove.emit()">
            <app-icon name="trash" [size]="16" /> Delete
          </button>
        }
        <a class="btn-secondary" [href]="'mailto:' + user().email">
          <app-icon name="mail" [size]="16" /> Email
        </a>
        @if (access.can('users.impersonate')) {
          <button type="button" class="btn-primary" (click)="impersonate()">
            <app-icon name="user" [size]="16" /> Impersonate
          </button>
        }
      </div>
    </aside>
  `,
})
export class UserDrawer {
  protected readonly access = inject(AccessService);
  private readonly impersonation = inject(ImpersonationService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);

  readonly user = input.required<AppUser>();
  readonly closed = output<void>();
  readonly edit = output<void>();
  readonly remove = output<void>();

  /** Esc closes the drawer, unless a dialog opened from it (edit, delete) is on top. */
  protected onEscape(): void {
    if (!this.document.querySelector('app-dialog')) this.closed.emit();
  }

  protected impersonate(): void {
    this.impersonation.start(this.user());
    this.router.navigateByUrl('/overview');
  }

  protected readonly stats = computed(() => {
    const u = this.user();
    return [
      { label: 'MRR', value: fmt.currency(u.mrr) },
      { label: 'Lifetime value (est.)', value: fmt.currency(u.mrr * 28) },
      { label: 'Seats', value: fmt.number(u.seats) },
      { label: 'Last active', value: fmt.relative(u.lastActiveAt) },
    ];
  });

  protected readonly details = computed(() => {
    const u = this.user();
    return [
      { label: 'Customer ID', value: u.id },
      { label: 'Company', value: u.company },
      { label: 'Country', value: u.country },
      { label: 'Plan', value: `${PLANS[u.plan].name}` },
      { label: 'Signed up', value: fmt.date(u.signedUpAt) },
    ];
  });
}
