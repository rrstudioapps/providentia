import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, FormRoot, email, form, required, validate } from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../../core/api/api-error';
import { Dialog } from '../../../shared/ui/dialog';
import { FieldError } from '../../../shared/ui/field-error';
import { Icon } from '../../../shared/ui/icon';
import { BillingApi } from '../data-access/billing.api';
import { PaymentMethod } from '../data-access/billing.models';
import { cardBrand, formatCardNumber, isExpired, luhnValid, parseExpiry } from '../data-access/card';

/** Card form in a modal. Emits the saved method; the page updates the card preview. */
@Component({
  selector: 'app-payment-method-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, FormRoot, FormField, FieldError, Icon],
  template: `
    <app-dialog title="Update payment method" (closed)="closed.emit()">
      <form id="payment-method-form" [formRoot]="cardForm" class="space-y-4">
        @if (serverError(); as err) {
          <div class="flex items-start gap-2 rounded-lg bg-bad-soft px-3.5 py-3 text-bad" role="alert">
            <app-icon name="circle-alert" [size]="16" class="mt-0.5" />
            {{ err }}
          </div>
        }

        <div>
          <label class="label" for="card-number">Card number</label>
          <div class="relative">
            <input
              id="card-number"
              class="input tabular pr-24"
              inputmode="numeric"
              autocomplete="cc-number"
              placeholder="1234 1234 1234 1234"
              [formField]="cardForm.cardNumber"
              (blur)="formatNumber()"
            />
            @if (brand(); as b) {
              <span class="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold tracking-wider text-muted uppercase">
                {{ b }}
              </span>
            }
          </div>
          <app-field-error [field]="cardForm.cardNumber" />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label" for="card-expiry">Expiry</label>
            <input
              id="card-expiry"
              class="input tabular"
              inputmode="numeric"
              autocomplete="cc-exp"
              placeholder="MM/YY"
              [formField]="cardForm.expiry"
            />
            <app-field-error [field]="cardForm.expiry" />
          </div>
          <div>
            <label class="label" for="card-cvc">Security code</label>
            <input
              id="card-cvc"
              class="input tabular"
              inputmode="numeric"
              autocomplete="cc-csc"
              [placeholder]="brand() === 'amex' ? '4 digits' : '3 digits'"
              [formField]="cardForm.cvc"
            />
            <app-field-error [field]="cardForm.cvc" />
          </div>
        </div>

        <div>
          <label class="label" for="billing-email">Billing email</label>
          <input id="billing-email" type="email" class="input" autocomplete="email" [formField]="cardForm.billingEmail" />
          <app-field-error [field]="cardForm.billingEmail" />
          <p class="mt-1.5 text-xs text-muted">Invoices and payment receipts are sent here.</p>
        </div>

        <p class="flex items-center gap-1.5 text-xs text-muted">
          <app-icon name="lock" [size]="14" /> Demo mode: try 4242 4242 4242 4242 with any future date.
        </p>
      </form>

      <ng-container dialog-actions>
        <button type="button" class="btn-ghost" (click)="closed.emit()">Cancel</button>
        <button type="submit" form="payment-method-form" class="btn-primary" [disabled]="cardForm().submitting()">
          {{ cardForm().submitting() ? 'Saving…' : 'Save card' }}
        </button>
      </ng-container>
    </app-dialog>
  `,
})
export class PaymentMethodDialog {
  private readonly api = inject(BillingApi);

  readonly current = input.required<PaymentMethod>();
  readonly saved = output<PaymentMethod>();
  readonly closed = output<void>();

  protected readonly serverError = signal<string | null>(null);

  private readonly model = linkedSignal(() => ({
    cardNumber: '',
    expiry: '',
    cvc: '',
    billingEmail: this.current().billingEmail,
  }));

  protected readonly cardForm = form(
    this.model,
    (f) => {
      required(f.cardNumber, { message: 'Card number is required' });
      validate(f.cardNumber, ({ value }) => {
        if (!value()) return undefined;
        if (!luhnValid(value())) return { kind: 'card', message: 'This card number is not valid' };
        if (!cardBrand(value())) return { kind: 'brand', message: 'We accept Visa, Mastercard and American Express' };
        return undefined;
      });
      required(f.expiry, { message: 'Expiry date is required' });
      validate(f.expiry, ({ value }) => {
        if (!value()) return undefined;
        const expiry = parseExpiry(value());
        if (!expiry) return { kind: 'expiry', message: 'Use the MM/YY format' };
        return isExpired(expiry) ? { kind: 'expired', message: 'This card has expired' } : undefined;
      });
      required(f.cvc, { message: 'Security code is required' });
      validate(f.cvc, ({ value, valueOf }) => {
        const length = cardBrand(valueOf(f.cardNumber)) === 'amex' ? 4 : 3;
        return !value() || new RegExp(`^\\d{${length}}$`).test(value())
          ? undefined
          : { kind: 'cvc', message: `Enter the ${length}-digit code` };
      });
      required(f.billingEmail, { message: 'Billing email is required' });
      email(f.billingEmail, { message: 'Enter a valid email address' });
    },
    {
      submission: {
        action: async (f) => {
          this.serverError.set(null);
          const { cardNumber, expiry, billingEmail } = f().value();
          const { month, year } = parseExpiry(expiry)!;
          try {
            const method = await firstValueFrom(
              this.api.updatePaymentMethod({ cardNumber, expMonth: month, expYear: year, billingEmail }),
            );
            this.saved.emit(method);
          } catch (e) {
            this.serverError.set(errorMessage(e));
          }
          return undefined;
        },
      },
    },
  );

  protected readonly brand = computed(() => cardBrand(this.model().cardNumber));

  protected formatNumber(): void {
    this.model.update((m) => ({ ...m, cardNumber: formatCardNumber(m.cardNumber) }));
  }
}
