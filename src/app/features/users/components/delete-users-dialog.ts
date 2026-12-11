import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../../core/api/api-error';
import { Dialog } from '../../../shared/ui/dialog';
import { Icon } from '../../../shared/ui/icon';
import { UsersApi } from '../data-access/users.api';
import { AppUser } from '../data-access/users.models';

/** Asks for confirmation, then deletes one or more accounts. */
@Component({
  selector: 'app-delete-users-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, Icon],
  template: `
    <app-dialog [title]="title()" (closed)="closed.emit()">
      <div class="space-y-3">
        @if (users().length === 1) {
          <p>
            <b>{{ users()[0].name }}</b> ({{ users()[0].company }}) will lose access and their data will be removed.
          </p>
        } @else {
          <p>These {{ users().length }} accounts will lose access and their data will be removed.</p>
        }
        <p class="text-muted">This can't be undone.</p>
        @if (error(); as err) {
          <div class="flex items-start gap-2 rounded-lg bg-bad-soft px-3.5 py-3 text-bad" role="alert">
            <app-icon name="circle-alert" [size]="16" class="mt-0.5" />
            {{ err }}
          </div>
        }
      </div>

      <ng-container dialog-actions>
        <button type="button" class="btn-ghost" (click)="closed.emit()">Cancel</button>
        <button type="button" class="btn-danger" [disabled]="busy()" (click)="confirm()">
          <app-icon name="trash" [size]="16" />
          {{ busy() ? 'Deleting…' : users().length === 1 ? 'Delete user' : 'Delete ' + users().length + ' users' }}
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class DeleteUsersDialog {
  private readonly api = inject(UsersApi);

  readonly users = input.required<AppUser[]>();
  readonly deleted = output<string[]>();
  readonly closed = output<void>();

  protected readonly busy = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly title = computed(() => (this.users().length === 1 ? 'Delete user?' : `Delete ${this.users().length} users?`));

  protected async confirm(): Promise<void> {
    const ids = this.users().map((u) => u.id);
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.delete(ids));
      this.deleted.emit(ids);
    } catch (e) {
      this.error.set(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
