import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/api/api-error';
import { AccessService } from '../../core/auth/access.service';
import { PLANS, PlanId } from '../../core/models/plan';
import { Dialog } from '../../shared/ui/dialog';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { SegmentOption, Segmented } from '../../shared/ui/segmented';
import { ToastService } from '../../shared/ui/toast.service';
import { fmt } from '../../shared/utils/format';
import { InvoiceStatusBadge } from './components/invoice-status-badge';
import { PaymentMethodDialog } from './components/payment-method-dialog';
import { PlanGrid } from './components/plan-grid';
import { UsageMeter } from './components/usage-meter';
import { BillingApi } from './data-access/billing.api';
import { BillingCycle, Invoice, PaymentMethod, Subscription } from './data-access/billing.models';
import { LoadError } from '../../shared/ui/load-error';

@Component({
  selector: 'app-billing-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Segmented, UsageMeter, InvoiceStatusBadge, PlanGrid, Dialog, PaymentMethodDialog, LoadError],
  template: `
    <app-page-header title="Billing" description="Manage your subscription, usage and invoices." />

    @if (billing.error(); as err) {
      <app-load-error class="mb-6 block" [message]="message(err)" (retry)="billing.reload()" />
    }

    <!-- value() throws while the resource is in error: read it only when there is one -->
    @if (billing.hasValue() ? billing.value() : undefined; as data) {
      @if (subscription(); as sub) {
        @if (sub.cancelAtPeriodEnd) {
          <div class="mb-4 flex flex-col gap-3 rounded-xl border border-warn/30 bg-warn-soft p-4 text-sm sm:flex-row sm:items-center sm:justify-between" role="status">
            <span class="flex items-center gap-2 text-warn">
              <app-icon name="circle-alert" [size]="16" />
              Your subscription will end on {{ date(sub.currentPeriodEnd) }}.
            </span>
            @if (canManage()) {
              <button type="button" class="btn-secondary" (click)="resume()" [disabled]="busy()">Resume subscription</button>
            }
          </div>
        }

        <section class="grid gap-4 lg:grid-cols-3">
          <!-- Current plan -->
          <div class="card p-5 lg:col-span-2">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p class="text-sm text-muted">Current plan</p>
                <div class="mt-1 flex items-center gap-2">
                  <h2 class="text-2xl font-semibold tracking-tight">{{ planName(sub.plan) }}</h2>
                  <span class="badge bg-good-soft text-good capitalize">{{ sub.status }}</span>
                </div>
                <p class="mt-1 text-sm text-ink-2">
                  <span class="text-lg font-semibold text-ink">{{ currency(sub.amount) }}</span>
                  / {{ sub.cycle === 'monthly' ? 'month' : 'year' }}
                  · {{ sub.cancelAtPeriodEnd ? 'ends' : 'renews' }} on {{ date(sub.currentPeriodEnd) }}
                </p>
              </div>
              @if (canManage()) {
                <div class="flex gap-2">
                  @if (!sub.cancelAtPeriodEnd) {
                    <button type="button" class="btn-ghost" (click)="confirmCancel.set(true)">Cancel plan</button>
                  }
                  <button type="button" class="btn-primary" (click)="scrollToPlans()">
                    <app-icon name="zap" [size]="16" /> Upgrade
                  </button>
                </div>
              }
            </div>
            @if (!canManage()) {
              <p class="mt-4 text-sm text-muted">Only the workspace Owner can change the plan or payment method.</p>
            }

            <div class="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2">
              @for (metric of data.usage; track metric.id) {
                <app-usage-meter [metric]="metric" />
              }
            </div>
          </div>

          <!-- Payment method -->
          <div class="card flex flex-col p-5">
            <p class="text-sm text-muted">Payment method</p>
            @if (paymentMethod(); as card) {
              <div class="mt-4 rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 p-5 text-white shadow-inner">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-semibold tracking-widest uppercase">{{ card.brand }}</span>
                  <app-icon name="credit-card" class="text-white/70" />
                </div>
                <p class="tabular mt-6 text-lg tracking-[0.12em] whitespace-nowrap">•••• •••• •••• {{ card.last4 }}</p>
                <p class="mt-2 text-xs text-white/70">
                  Expires {{ pad(card.expMonth) }}/{{ card.expYear }}
                </p>
              </div>
              <dl class="mt-4 space-y-2 text-sm">
                <div class="flex justify-between gap-2">
                  <dt class="text-muted">Billing email</dt>
                  <dd class="truncate font-medium">{{ card.billingEmail }}</dd>
                </div>
              </dl>
            }
            @if (canManage()) {
              <button type="button" class="btn-secondary mt-5 w-full lg:mt-auto" (click)="editingCard.set(true)">
                Update payment method
              </button>
            }
          </div>
        </section>

        <!-- Plans -->
        <section id="plans" class="card mt-4 scroll-mt-20">
          <div class="card-header">
            <div>
              <h2 class="card-title">Plans</h2>
              <p class="text-xs text-muted">Save up to 17% with yearly billing.</p>
            </div>
            <app-segmented [options]="cycles" [(value)]="cycle" aria-label="Billing cycle" />
          </div>
          <div class="p-5">
            <app-plan-grid
              [plans]="data.plans"
              [cycle]="cycle()"
              [current]="sub.plan"
              [currentCycle]="sub.cycle"
              [canChoose]="canManage()"
              (choose)="pendingPlan.set($event)"
            />
          </div>
        </section>
      }

      <!-- Invoices -->
      <section class="card mt-4">
        <div class="card-header">
          <h2 class="card-title">Invoice history</h2>
          <span class="text-xs text-muted">{{ data.invoices.length }} invoices</span>
        </div>
        <!-- Phones: one row per invoice with the essentials -->
        <ul class="divide-y divide-line sm:hidden" aria-label="Invoices">
          @for (inv of data.invoices; track inv.id) {
            <li class="flex items-center gap-3 py-3 pr-2 pl-5">
              <div class="min-w-0 flex-1">
                <p class="flex items-center gap-2">
                  <span class="tabular font-medium">{{ inv.number }}</span>
                  <app-invoice-status-badge [status]="inv.status" />
                </p>
                <p class="mt-0.5 truncate text-xs text-muted">{{ date(inv.date) }} · {{ inv.description }}</p>
              </div>
              <span class="tabular shrink-0 font-medium">{{ cents(inv.amount) }}</span>
              <button type="button" class="btn-icon size-11 shrink-0" (click)="download(inv)" [attr.aria-label]="'Download ' + inv.number">
                <app-icon name="download" [size]="18" />
              </button>
            </li>
          }
        </ul>

        <div class="hidden overflow-x-auto sm:block">
          <table class="table min-w-[640px]">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Date</th>
                <th>Description</th>
                <th>Status</th>
                <th class="text-right">Amount</th>
                <th class="w-12"><span class="sr-only">Download</span></th>
              </tr>
            </thead>
            <tbody>
              @for (inv of data.invoices; track inv.id) {
                <tr>
                  <td class="tabular font-medium">{{ inv.number }}</td>
                  <td class="tabular text-ink-2">{{ date(inv.date) }}</td>
                  <td class="text-ink-2">{{ inv.description }}</td>
                  <td><app-invoice-status-badge [status]="inv.status" /></td>
                  <td class="tabular text-right font-medium">{{ cents(inv.amount) }}</td>
                  <td>
                    <button
                      type="button"
                      class="btn-icon size-8"
                      (click)="download(inv)"
                      [attr.aria-label]="'Download ' + inv.number"
                    >
                      <app-icon name="download" [size]="16" />
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    } @else if (billing.isLoading()) {
      <div class="grid gap-4 lg:grid-cols-3">
        <div class="card h-72 animate-pulse bg-surface-2/50 lg:col-span-2"></div>
        <div class="card h-72 animate-pulse bg-surface-2/50"></div>
        <div class="card h-96 animate-pulse bg-surface-2/50 lg:col-span-3"></div>
      </div>
    }

    @if (pendingPlan(); as plan) {
      <app-dialog title="Confirm plan change" (closed)="pendingPlan.set(null)">
        You're switching to <b class="text-ink">{{ planName(plan) }}</b> billed
        <b class="text-ink">{{ cycle() }}</b>. The change takes effect immediately and the
        difference is prorated on your next invoice.
        <ng-container dialog-actions>
          <button type="button" class="btn-ghost" (click)="pendingPlan.set(null)">Cancel</button>
          <button type="button" class="btn-primary" (click)="changePlan(plan)" [disabled]="busy()">
            {{ busy() ? 'Updating…' : 'Confirm change' }}
          </button>
        </ng-container>
      </app-dialog>
    }

    @if (editingCard() && paymentMethod(); as method) {
      <app-payment-method-dialog [current]="method" (saved)="cardSaved($event)" (closed)="editingCard.set(false)" />
    }

    @if (confirmCancel()) {
      <app-dialog title="Cancel subscription?" (closed)="confirmCancel.set(false)">
        Your workspace stays fully functional until the end of the current billing period.
        After that, dashboards become read-only and data is retained for 90 days.
        <ng-container dialog-actions>
          <button type="button" class="btn-ghost" (click)="confirmCancel.set(false)">Keep plan</button>
          <button type="button" class="btn-danger" (click)="cancel()" [disabled]="busy()">
            {{ busy() ? 'Canceling…' : 'Cancel subscription' }}
          </button>
        </ng-container>
      </app-dialog>
    }
  `,
})
export class BillingPage {
  private readonly api = inject(BillingApi);
  private readonly access = inject(AccessService);
  /** Changing the plan, cancelling or updating the card is for the workspace Owner only. */
  protected readonly canManage = computed(() => this.access.can('billing.manage'));
  protected readonly toast = inject(ToastService);

  protected readonly currency = fmt.currency;
  protected readonly cents = fmt.currencyCents;
  protected readonly date = fmt.date;
  protected readonly message = errorMessage;
  protected readonly pad = (n: number) => n.toString().padStart(2, '0');
  protected readonly planName = (id: PlanId) => PLANS[id].name;

  protected readonly cycles: SegmentOption<BillingCycle>[] = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
  ];

  protected readonly billing = rxResource({ stream: () => this.api.getOverview() });

  /** Local copy of the subscription, updated optimistically after mutations. */
  protected readonly subscription = linkedSignal<Subscription | undefined>(() =>
    this.billing.hasValue() ? this.billing.value().subscription : undefined,
  );
  protected readonly cycle = linkedSignal<BillingCycle>(() => this.subscription()?.cycle ?? 'monthly');

  protected readonly pendingPlan = signal<PlanId | null>(null);
  protected readonly confirmCancel = signal(false);
  protected readonly editingCard = signal(false);
  protected readonly paymentMethod = linkedSignal<PaymentMethod | undefined>(() =>
    this.billing.hasValue() ? this.billing.value().paymentMethod : undefined,
  );
  protected readonly busy = signal(false);

  protected scrollToPlans(): void {
    document.getElementById('plans')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  protected async changePlan(plan: PlanId): Promise<void> {
    await this.mutate(() => this.api.changePlan(plan, this.cycle()), `You're now on the ${PLANS[plan].name} plan.`);
    this.pendingPlan.set(null);
  }

  protected async cancel(): Promise<void> {
    await this.mutate(() => this.api.setCancelAtPeriodEnd(true), 'Your subscription will not renew.');
    this.confirmCancel.set(false);
  }

  protected resume(): Promise<void> {
    return this.mutate(() => this.api.setCancelAtPeriodEnd(false), 'Welcome back! Your subscription will renew.');
  }

  protected cardSaved(method: PaymentMethod): void {
    this.paymentMethod.set(method);
    this.editingCard.set(false);
    this.toast.success(`Card ending in ${method.last4} saved.`);
  }

  protected async download(invoice: Invoice): Promise<void> {
    try {
      const blob = await firstValueFrom(this.api.downloadInvoice(invoice));
      const url = URL.createObjectURL(blob);
      const ext = blob.type === 'application/pdf' ? 'pdf' : 'txt';
      Object.assign(document.createElement('a'), { href: url, download: `${invoice.number}.${ext}` }).click();
      URL.revokeObjectURL(url);
    } catch (e) {
      this.toast.error(errorMessage(e));
    }
  }

  private async mutate(call: () => ReturnType<BillingApi['changePlan']>, success: string): Promise<void> {
    this.busy.set(true);
    try {
      this.subscription.set(await firstValueFrom(call()));
      this.toast.success(success);
    } catch (e) {
      this.toast.error(errorMessage(e));
    } finally {
      this.busy.set(false);
    }
  }
}
