import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormField, FormRoot, email, form, required } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../../core/api/api-error';
import { PLAN_IDS, PLANS, PlanId } from '../../../core/models/plan';
import { Dialog } from '../../../shared/ui/dialog';
import { FieldError } from '../../../shared/ui/field-error';
import { Icon } from '../../../shared/ui/icon';
import { UsersApi } from '../data-access/users.api';
import { AppUser } from '../data-access/users.models';

/** Creates a customer account on a trial and sends the invitation email. */
@Component({
  selector: 'app-invite-user-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormRoot, FormField, FieldError, Icon],
  template: `
    <app-dialog title="Invite user" (closed)="closed.emit()">
      <form id="invite-user-form" [formRoot]="inviteForm" class="space-y-4">
        <p>They'll get an email to set a password and start a 14-day trial.</p>

        @if (serverError(); as err) {
          <div class="flex items-start gap-2 rounded-lg bg-bad-soft px-3.5 py-3 text-bad" role="alert">
            <app-icon name="circle-alert" [size]="16" class="mt-0.5" />
            {{ err }}
          </div>
        }

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="invite-name">Full name</label>
            <input id="invite-name" class="input" autocomplete="off" [formField]="inviteForm.name" />
            <app-field-error [field]="inviteForm.name" />
          </div>
          <div>
            <label class="label" for="invite-company">Company</label>
            <input id="invite-company" class="input" autocomplete="off" [formField]="inviteForm.company" />
            <app-field-error [field]="inviteForm.company" />
          </div>
        </div>

        <div>
          <label class="label" for="invite-email">Email</label>
          <input id="invite-email" type="email" class="input" autocomplete="off" [formField]="inviteForm.email" />
          <app-field-error [field]="inviteForm.email" />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="invite-plan">Trial plan</label>
            <select id="invite-plan" class="input" [formField]="inviteForm.plan">
              @for (p of planIds; track p) {
                <option [value]="p">{{ plans[p].name }}</option>
              }
            </select>
          </div>
          <div>
            <label class="label" for="invite-country">Country</label>
            <select id="invite-country" class="input" [formField]="inviteForm.country">
              @for (c of countries(); track c) {
                <option [value]="c">{{ c }}</option>
              }
            </select>
          </div>
        </div>
      </form>

      <ng-container dialog-actions>
        <button type="button" class="btn-ghost" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="invite-user-form" class="btn-primary" [disabled]="inviteForm().submitting()">
          {{ inviteForm().submitting() ? 'Sending…' : 'Send invite' }}
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class InviteUserDialog {
  private readonly api = inject(UsersApi);

  readonly countries = input.required<string[]>();
  readonly invited = output<AppUser>();
  readonly closed = output<void>();

  protected readonly plans = PLANS;
  protected readonly planIds = PLAN_IDS;
  protected readonly serverError = signal<string | null>(null);

  private readonly model = signal({
    name: '',
    company: '',
    email: '',
    plan: 'growth' as PlanId,
    country: 'United States',
  });

  protected readonly inviteForm = form(
    this.model,
    (f) => {
      required(f.name, { message: 'Name is required' });
      required(f.company, { message: 'Company is required' });
      required(f.email, { message: 'Email is required' });
      email(f.email, { message: 'Enter a valid email address' });
    },
    {
      submission: {
        action: async (f) => {
          this.serverError.set(null);
          try {
            this.invited.emit(await firstValueFrom(this.api.invite(f().value())));
          } catch (e) {
            this.serverError.set(errorMessage(e));
          }
          return undefined;
        },
      },
    },
  );
}
