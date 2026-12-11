import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ThemeService } from '../../core/theme/theme.service';
import { Icon } from '../../shared/ui/icon';

/** Split-screen frame for login / registration. The brand panel hides below lg. */
@Component({
  selector: 'app-auth-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Icon],
  host: { class: 'grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]' },
  template: `
    <div class="flex flex-col px-4 py-6 sm:px-10">
      <div class="flex items-center justify-between">
        <a href="/" class="flex items-center gap-2.5">
          <span class="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink">
            <app-icon name="logo" [size]="18" />
          </span>
          <span class="text-base font-semibold tracking-tight">Providentia</span>
        </a>
        <button
          type="button"
          class="btn-icon"
          (click)="theme.toggle()"
          [attr.aria-label]="theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode'"
        >
          <app-icon [name]="theme.isDark() ? 'sun' : 'moon'" />
        </button>
      </div>

      <div class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
        <router-outlet />
      </div>

      <p class="text-center text-xs text-muted">© {{ year }} Providentia Labs. All rights reserved.</p>
    </div>

    <aside
      class="relative hidden overflow-hidden bg-brand-panel lg:flex lg:flex-col lg:justify-between lg:p-12"
      aria-hidden="true"
    >
      <div
        class="absolute inset-0 opacity-30"
        style="background-image: radial-gradient(circle at 20% 20%, rgba(255,255,255,.35), transparent 40%), radial-gradient(circle at 80% 70%, rgba(255,255,255,.25), transparent 45%)"
      ></div>

      <div class="relative max-w-md text-white">
        <p class="text-sm font-medium text-white/85">Revenue analytics for modern SaaS</p>
        <h2 class="mt-3 text-3xl leading-tight font-semibold">
          Know your MRR, churn and growth drivers — at a glance.
        </h2>
      </div>

      <!-- Decorative KPI preview: the MRR figures match the demo data (core/mock/revenue-history.ts) -->
      <div class="relative grid gap-4 text-white sm:grid-cols-2">
        <div class="rounded-xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur">
          <p class="text-xs text-white/85">Monthly recurring revenue</p>
          <p class="mt-2 text-2xl font-semibold">$183,227</p>
          <p class="mt-1 text-xs text-white/85">+4.6% vs last month</p>
          <svg viewBox="0 0 200 48" class="mt-4 h-12 w-full" fill="none">
            <path
              d="M0 40 C 25 36, 35 30, 55 31 S 90 22, 110 24 S 150 12, 170 10 S 195 6, 200 4"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
        </div>
        <div class="rounded-xl bg-white/10 p-5 ring-1 ring-white/20 backdrop-blur">
          <p class="text-xs text-white/85">Net revenue retention</p>
          <p class="mt-2 text-2xl font-semibold">118%</p>
          <p class="mt-1 text-xs text-white/85">Top quartile for B2B SaaS</p>
          <div class="mt-4 flex h-12 items-end gap-1.5">
            @for (h of bars; track $index) {
              <span class="flex-1 rounded-t-sm bg-white/70" [style.height.%]="h"></span>
            }
          </div>
        </div>
        <blockquote class="rounded-xl bg-white/10 p-5 text-sm ring-1 ring-white/20 backdrop-blur sm:col-span-2">
          “We replaced three spreadsheets and a BI tool with Providentia. Our board deck now takes
          ten minutes.”
          <footer class="mt-3 text-xs text-white/85">Jamie Rivera · VP Finance, Northbeam</footer>
        </blockquote>
      </div>
    </aside>
  `,
})
export class AuthLayout {
  protected readonly theme = inject(ThemeService);
  protected readonly year = new Date().getFullYear();
  protected readonly bars = [38, 52, 46, 61, 58, 72, 69, 84, 92];
}
