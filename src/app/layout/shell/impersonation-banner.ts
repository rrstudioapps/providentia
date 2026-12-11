import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ImpersonationService } from '../../core/auth/impersonation.service';
import { Icon } from '../../shared/ui/icon';

@Component({
  selector: 'app-impersonation-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    @if (impersonation.target(); as target) {
      <div class="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-warn/30 bg-warn-soft px-4 py-2 text-sm text-warn sm:px-6" role="status">
        <app-icon name="eye" [size]="16" />
        <span class="min-w-0 flex-1">
          Viewing as <b>{{ target.name }}</b> ({{ target.company }}). Every action is logged.
        </span>
        <button type="button" class="rounded-md border border-warn/40 px-2.5 py-1 font-medium hover:bg-warn/10" (click)="stop()">
          Stop impersonating
        </button>
      </div>
    }
  `,
})
export class ImpersonationBanner {
  protected readonly impersonation = inject(ImpersonationService);
  private readonly router = inject(Router);

  protected stop(): void {
    this.impersonation.stop();
    this.router.navigateByUrl('/users');
  }
}
