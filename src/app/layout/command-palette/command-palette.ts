import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { debounceTime, map, of } from 'rxjs';
import { apiProvider } from '../../core/api/provide-api';
import { AccessService } from '../../core/auth/access.service';
import { AuthService } from '../../core/auth/auth.service';
import { ThemeService } from '../../core/theme/theme.service';
import { UsersApi } from '../../features/users/data-access/users.api';
import { HttpUsersApi } from '../../features/users/data-access/users.api.http';
import { MockUsersApi } from '../../features/users/data-access/users.api.mock';
import { Icon, IconName } from '../../shared/ui/icon';
import { allowedNavigation } from '../navigation';

interface Command {
  id: string;
  group: 'Customers' | 'Pages' | 'Actions';
  label: string;
  hint?: string;
  icon: IconName;
  run: () => void;
}

const SETTINGS_PAGES: { label: string; path: string; icon: IconName }[] = [
  { label: 'Profile settings', path: '/settings/profile', icon: 'user' },
  { label: 'Notification settings', path: '/settings/notifications', icon: 'bell' },
  { label: 'Appearance settings', path: '/settings/appearance', icon: 'moon' },
  { label: 'Security settings', path: '/settings/security', icon: 'lock' },
  { label: 'Team settings', path: '/settings/team', icon: 'users' },
  { label: 'API keys & webhooks', path: '/settings/developers', icon: 'plug' },
];

/**
 * Global search (Ctrl/⌘ K): pages, actions and customers. Lazy loaded by the
 * topbar the first time it opens, together with the users API it searches.
 */
@Component({
  selector: 'app-command-palette',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  providers: [apiProvider(UsersApi, { mock: MockUsersApi, http: HttpUsersApi })],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div class="fixed inset-0 z-50 bg-black/50 p-4 pt-[12vh]" (click)="closed.emit()">
      <div
        class="card mx-auto w-full max-w-xl overflow-hidden shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-center gap-3 border-b border-line px-4">
          <app-icon name="search" [size]="18" class="text-muted" />
          <input
            #input
            class="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
            placeholder="Search customers, pages and actions…"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-autocomplete="list"
            [attr.aria-activedescendant]="active() ? 'cmd-' + active()!.id : null"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown.arrowdown)="move(1, $event)"
            (keydown.arrowup)="move(-1, $event)"
            (keydown.enter)="run(active())"
          />
          <kbd class="rounded border border-line px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>

        <ul id="palette-results" class="max-h-[50vh] overflow-y-auto p-2" role="listbox" aria-label="Results">
          @for (cmd of results(); track cmd.id; let i = $index) {
            @if (i === 0 || results()[i - 1].group !== cmd.group) {
              <li class="px-3 pt-3 pb-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase" role="presentation">
                {{ cmd.group }}
              </li>
            }
            <li
              [id]="'cmd-' + cmd.id"
              role="option"
              [attr.aria-selected]="i === activeIndex()"
              class="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm"
              [class.bg-surface-2]="i === activeIndex()"
              (mousemove)="activeIndex.set(i)"
              (click)="run(cmd)"
            >
              <app-icon [name]="cmd.icon" [size]="16" class="text-muted" />
              <span class="min-w-0 flex-1 truncate">{{ cmd.label }}</span>
              @if (cmd.hint) {
                <span class="truncate text-xs text-muted">{{ cmd.hint }}</span>
              }
            </li>
          } @empty {
            <li class="px-3 py-10 text-center text-sm text-muted">
              {{ customers.isLoading() ? 'Searching…' : 'No results for "' + query() + '"' }}
            </li>
          }
        </ul>
      </div>
    </div>
  `,
})
export class CommandPalette {
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  private readonly auth = inject(AuthService);
  private readonly access = inject(AccessService);
  private readonly usersApi = inject(UsersApi);

  readonly closed = output<void>();

  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  protected readonly query = signal('');
  private readonly term = toSignal(toObservable(this.query).pipe(debounceTime(200), map((q) => q.trim())), {
    initialValue: '',
  });

  protected readonly customers = rxResource({
    params: () => this.term(),
    stream: ({ params: search }) =>
      search.length < 2
        ? of([])
        : this.usersApi
            .list({
              search,
              plan: 'all',
              status: 'all',
              country: 'all',
              sort: { field: 'mrr', direction: 'desc' },
              page: 1,
              pageSize: 5,
            })
            .pipe(map((page) => page.items)),
  });

  private readonly staticCommands = computed<Command[]>(() => [
    ...allowedNavigation((p) => this.access.can(p)).flatMap((section) => section.items).map((item) => this.goTo(item.label, item.path, item.icon)),
    ...SETTINGS_PAGES.map((p) => this.goTo(p.label, p.path, p.icon)),
    {
      id: 'theme',
      group: 'Actions',
      label: this.theme.isDark() ? 'Switch to light mode' : 'Switch to dark mode',
      icon: this.theme.isDark() ? 'sun' : 'moon',
      run: () => this.theme.toggle(),
    },
    {
      id: 'sign-out',
      group: 'Actions',
      label: 'Sign out',
      icon: 'log-out',
      run: () => this.auth.logout().subscribe({ complete: () => this.router.navigateByUrl('/login') }),
    },
  ]);

  protected readonly results = computed<Command[]>(() => {
    const q = this.query().trim().toLowerCase();
    const customers: Command[] = (this.customers.value() ?? []).map((u) => ({
      id: u.id,
      group: 'Customers',
      label: u.name,
      hint: `${u.company} · ${u.email}`,
      icon: 'user',
      run: () => this.router.navigate(['/users'], { queryParams: { q: u.email } }),
    }));
    const matching = this.staticCommands().filter((c) => !q || c.label.toLowerCase().includes(q));
    return [...customers, ...matching];
  });

  /** Back to the first result whenever the list changes. */
  protected readonly activeIndex = linkedSignal({ source: this.results, computation: () => 0 });
  protected readonly active = computed(() => this.results()[this.activeIndex()] ?? null);

  constructor() {
    afterNextRender(() => this.input().nativeElement.focus());
  }

  protected move(step: number, event: Event): void {
    event.preventDefault();
    const count = this.results().length;
    if (count) this.activeIndex.update((i) => (i + step + count) % count);
  }

  protected run(cmd: Command | null): void {
    if (!cmd) return;
    this.closed.emit();
    cmd.run();
  }

  private goTo(label: string, path: string, icon: IconName): Command {
    return { id: path, group: 'Pages', label, hint: path, icon, run: () => this.router.navigateByUrl(path) };
  }
}
