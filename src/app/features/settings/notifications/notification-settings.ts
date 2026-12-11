import { ChangeDetectionStrategy, Component, inject, linkedSignal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { FieldTree, FormField, FormRoot, form, min } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../../core/api/api-error';
import { FieldError } from '../../../shared/ui/field-error';
import { ToastService } from '../../../shared/ui/toast.service';
import { SettingsApi } from '../data-access/settings.api';
import { NotificationPrefs } from '../data-access/settings.models';
import { SettingsCard } from '../settings-card';
import { LoadError } from '../../../shared/ui/load-error';

type ToggleKey =
  'weeklyReport' | 'churnAlerts' | 'paymentFailures' | 'newSignups' | 'productUpdates';

const DEFAULTS: NotificationPrefs = {
  weeklyReport: false,
  churnAlerts: false,
  paymentFailures: false,
  newSignups: false,
  productUpdates: false,
  churnAlertThreshold: 0,
  channel: 'email',
};

@Component({
  selector: 'app-notification-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot, FieldError, SettingsCard, LoadError],
  template: `
    @if (prefs.error(); as err) {
      <app-load-error [message]="message(err)" (retry)="prefs.reload()" />
    } @else {
      <form [formRoot]="prefsForm" class="space-y-6">
        <app-settings-card
          title="Email & alerts"
          description="Choose what Providentia should tell you about."
        >
          <ul class="-my-3 divide-y divide-line">
            @for (item of toggles; track item.key) {
              <li class="flex items-start justify-between gap-6 py-3">
                <label [for]="item.key" class="cursor-pointer">
                  <span class="block text-sm font-medium">{{ item.label }}</span>
                  <span class="block text-xs text-muted">{{ item.hint }}</span>
                </label>
                <input
                  [id]="item.key"
                  type="checkbox"
                  class="switch mt-0.5"
                  [formField]="toggleField(item.key)"
                />
              </li>
            }
          </ul>
        </app-settings-card>

        <app-settings-card
          title="Delivery"
          description="Where alerts are sent and when they trigger."
        >
          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <label class="label" for="channel">Channel</label>
              <select id="channel" class="input" [formField]="prefsForm.channel">
                <option value="email">Email</option>
                <option value="slack">Slack</option>
                <option value="both">Email + Slack</option>
              </select>
            </div>
            <div>
              <label class="label" for="threshold">Churn alert threshold (MRR, USD)</label>
              <input
                id="threshold"
                type="number"
                class="input"
                [formField]="prefsForm.churnAlertThreshold"
                [attr.aria-invalid]="prefsForm.churnAlertThreshold().invalid()"
              />
              <app-field-error [field]="prefsForm.churnAlertThreshold" />
              <p class="mt-1.5 text-xs text-muted">
                Only alert when a churned account paid at least this much.
              </p>
            </div>
          </div>

          <div card-footer class="flex justify-end gap-2 border-t border-line px-5 py-4">
            <button
              type="submit"
              class="btn-primary"
              [disabled]="!prefsForm().dirty() || prefsForm().submitting()"
            >
              {{ prefsForm().submitting() ? 'Saving…' : 'Save preferences' }}
            </button>
          </div>
        </app-settings-card>
      </form>
    }
  `,
})
export class NotificationSettings {
  private readonly api = inject(SettingsApi);
  private readonly toast = inject(ToastService);

  protected readonly toggles: { key: ToggleKey; label: string; hint: string }[] = [
    {
      key: 'weeklyReport',
      label: 'Weekly report',
      hint: 'MRR, churn and growth summary every Monday.',
    },
    { key: 'churnAlerts', label: 'Churn alerts', hint: 'When a customer cancels or downgrades.' },
    { key: 'paymentFailures', label: 'Failed payments', hint: 'When a renewal charge fails.' },
    { key: 'newSignups', label: 'New sign-ups', hint: 'A digest of new trials and subscriptions.' },
    {
      key: 'productUpdates',
      label: 'Product updates',
      hint: 'New Providentia features, at most once a month.',
    },
  ];

  protected readonly message = errorMessage;
  protected readonly prefs = rxResource({ stream: () => this.api.getNotifications() });
  private readonly model = linkedSignal<NotificationPrefs>(() =>
    this.prefs.hasValue() ? this.prefs.value() : DEFAULTS,
  );

  protected readonly prefsForm = form(
    this.model,
    (p) => {
      min(p.churnAlertThreshold, 0, { message: 'Must be zero or more' });
    },
    {
      submission: {
        action: async (f) => {
          try {
            const saved = await firstValueFrom(this.api.updateNotifications(f().value()));
            f().reset(saved);
            this.toast.success('Notification preferences saved.');
          } catch (e) {
            this.toast.error(errorMessage(e));
          }
          return undefined;
        },
      },
    },
  );

  /** Explicit return type keeps template type-checking cheap. */
  protected toggleField(key: ToggleKey): FieldTree<boolean> {
    return this.prefsForm[key];
  }
}
