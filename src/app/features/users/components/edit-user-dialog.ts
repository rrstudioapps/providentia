import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, FormRoot, email, form, min, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../../core/api/api-error';
import { PLAN_IDS, PLANS } from '../../../core/models/plan';
import { Dialog } from '../../../shared/ui/dialog';
import { FieldError } from '../../../shared/ui/field-error';
import { Icon } from '../../../shared/ui/icon';
import { UsersApi } from '../data-access/users.api';
import { AppUser, USER_STATUS_LABELS, UpdateUserRequest, UserStatus } from '../data-access/users.models';

/** Edits an account's profile, plan and status. MRR is not editable: it comes from billing. */
@Component({
  selector: 'app-edit-user-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormRoot, FormField, FieldError, Icon],
  template: `
    <app-dialog title="Edit user" (closed)="closed.emit()">
      <form id="edit-user-form" [formRoot]="editForm" class="space-y-4">
        @if (serverError(); as err) {
          <div class="flex items-start gap-2 rounded-lg bg-bad-soft px-3.5 py-3 text-bad" role="alert">
            <app-icon name="circle-alert" [size]="16" class="mt-0.5" />
            {{ err }}
          </div>
        }

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="edit-name">Full name</label>
            <input id="edit-name" class="input" autocomplete="off" [formField]="editForm.name" />
            <app-field-error [field]="editForm.name" />
          </div>
          <div>
            <label class="label" for="edit-company">Company</label>
            <input id="edit-company" class="input" autocomplete="off" [formField]="editForm.company" />
            <app-field-error [field]="editForm.company" />
          </div>
        </div>

        <div>
          <label class="label" for="edit-email">Email</label>
          <input id="edit-email" type="email" class="input" autocomplete="off" [formField]="editForm.email" />
          <app-field-error [field]="editForm.email" />
        </div>

        <div class="grid gap-4 sm:grid-cols-3">
          <div>
            <label class="label" for="edit-plan">Plan</label>
            <select id="edit-plan" class="input" [formField]="editForm.plan">
              @for (p of planIds; track p) {
                <option [value]="p">{{ plans[p].name }}</option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="edit-status">Status</label>
            <select id="edit-status" class="input" [formField]="editForm.status">
              @for (s of statuses; track s.value) {
                <option [value]="s.value">{{ s.label }}</option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="edit-seats">Seats</label>
            <input id="edit-seats" type="number" class="input" [formField]="editForm.seats" />
            <app-field-error [field]="editForm.seats" />
          </div>
        </div>

        <div>
          <label class="label" for="edit-country">Country</label>
          <select id="edit-country" class="input" [formField]="editForm.country">
            @for (c of countries(); track c) {
              <option [value]="c">{{ c }}</option>
            }
          </select>
        </div>
      </form>

      <ng-container dialog-actions>
        <button type="button" class="btn-ghost" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="edit-user-form" class="btn-primary" [disabled]="editForm().submitting()">
          {{ editForm().submitting() ? 'Saving…' : 'Save changes' }}
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class EditUserDialog {
  private readonly api = inject(UsersApi);

  readonly user = input.required<AppUser>();
  readonly countries = input.required<string[]>();
  readonly saved = output<AppUser>();
  readonly closed = output<void>();

  protected readonly plans = PLANS;
  protected readonly planIds = PLAN_IDS;
  protected readonly statuses = (Object.entries(USER_STATUS_LABELS) as [UserStatus, string][]).map(([value, label]) => ({ value, label }));
  protected readonly serverError = signal<string | null>(null);

  /** Editable copy of the user's fields (starts from the user, then follows the form). */
  private readonly model = linkedSignal<Required<UpdateUserRequest>>(() => {
    const { name, company, email, plan, status, seats, country } = this.user();
    return { name, company, email, plan, status, seats, country };
  });

  protected readonly editForm = form(
    this.model,
    (f) => {
      required(f.name, { message: 'Name is required' });
      required(f.company, { message: 'Company is required' });
      required(f.email, { message: 'Email is required' });
      email(f.email, { message: 'Enter a valid email address' });
      min(f.seats, 1, { message: 'At least 1 seat' });
    },
    {
      submission: {
        action: async (f) => {
          this.serverError.set(null);
          try {
            this.saved.emit(await firstValueFrom(this.api.update(this.user().id, f().value())));
          } catch (e) {
            this.serverError.set(errorMessage(e));
          }
          return undefined;
        },
      },
    },
  );
}
