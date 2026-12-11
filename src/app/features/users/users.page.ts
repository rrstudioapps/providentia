import { ChangeDetectionStrategy, Component, computed, effect, inject, linkedSignal, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { debounceTime, distinctUntilChanged, firstValueFrom } from 'rxjs';
import { errorMessage } from '../../core/api/api-error';
import { AccessService } from '../../core/auth/access.service';
import { Sort } from '../../core/models/page';
import { PLAN_IDS, PLANS, PlanId } from '../../core/models/plan';
import { Avatar } from '../../shared/ui/avatar';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Pagination } from '../../shared/ui/pagination';
import { ToastService } from '../../shared/ui/toast.service';
import { PlanBadge } from '../../shared/ui/plan-badge';
import { downloadCsv } from '../../shared/utils/csv';
import { fmt } from '../../shared/utils/format';
import { DeleteUsersDialog } from './components/delete-users-dialog';
import { EditUserDialog } from './components/edit-user-dialog';
import { InviteUserDialog } from './components/invite-user-dialog';
import { UserDrawer } from './components/user-drawer';
import { UserStatusBadge } from './components/user-status-badge';
import { UsersApi } from './data-access/users.api';
import { parseUsersUrlState, toUsersQueryParams } from './users-url-state';
import { LoadError } from '../../shared/ui/load-error';
import {
  AppUser,
  USER_STATUS_LABELS,
  UserPage,
  UserQuery,
  UserSortField,
  UserStatus,
} from './data-access/users.models';

type StatusTab = UserStatus | 'all';

@Component({
  selector: 'app-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeader, Icon, Avatar, PlanBadge, UserStatusBadge, Pagination, UserDrawer, InviteUserDialog, EditUserDialog, DeleteUsersDialog, LoadError],
  template: `
    <app-page-header title="Users" description="Every customer account, its plan, revenue and engagement.">
      <button type="button" class="btn-secondary" (click)="exportAll()" [disabled]="exporting()">
        <app-icon name="download" [size]="16" />
        {{ exporting() ? 'Exporting…' : 'Export CSV' }}
      </button>
      @if (access.can('users.write')) {
        <button type="button" class="btn-primary" (click)="inviting.set(true)">
          <app-icon name="user-plus" [size]="16" /> Invite user
        </button>
      }
    </app-page-header>

    <div class="card">
      <!-- Status tabs -->
      <!-- On phones the tabs scroll: the fade on the right shows there is more. -->
      <div
        class="flex gap-1 overflow-x-auto border-b border-line px-3 pr-10 [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)] sm:pr-3 sm:[mask-image:none]"
        role="tablist"
        aria-label="Filter by status"
      >
        @for (tab of statusTabs; track tab.value) {
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="status() === tab.value"
            class="-mb-px flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors"
            [class]="status() === tab.value ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'"
            (click)="status.set(tab.value)"
          >
            {{ tab.label }}
            <span class="tabular rounded-full bg-surface-2 px-1.5 py-0.5 text-[11px] text-ink-2">
              {{ result()?.statusCounts?.[tab.value] ?? '–' }}
            </span>
          </button>
        }
      </div>

      <!-- Filters -->
      <div class="flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <label class="relative flex-1">
          <span class="sr-only">Search users</span>
          <app-icon name="search" [size]="16" class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
          <input
            type="search"
            class="input pl-9"
            placeholder="Search by name, email or company…"
            [value]="search()"
            (input)="search.set($any($event.target).value)"
          />
        </label>
        <div class="grid grid-cols-2 gap-3 md:flex">
          <!-- Phones have no column headers: sorting moves here. -->
          <div class="col-span-2 sm:hidden">
            <select class="input" aria-label="Sort by" [value]="sortKey()" (change)="setSortKey($any($event.target).value)">
              @for (o of sortOptions; track o.value) {
                <option [value]="o.value" [selected]="o.value === sortKey()">Sort: {{ o.label }}</option>
              }
            </select>
          </div>
          <label>
            <span class="sr-only">Plan</span>
            <select class="input md:w-40" [value]="plan()" (change)="plan.set($any($event.target).value)">
              <option value="all">All plans</option>
              @for (p of planIds; track p) {
                <option [value]="p" [selected]="p === plan()">{{ plans[p].name }}</option>
              }
            </select>
          </label>
          <label>
            <span class="sr-only">Country</span>
            <select class="input md:w-44" [value]="country()" (change)="country.set($any($event.target).value)">
              <option value="all">All countries</option>
              @for (c of result()?.countries ?? []; track c) {
                <option [value]="c" [selected]="c === country()">{{ c }}</option>
              }
            </select>
          </label>
        </div>
        @if (hasFilters()) {
          <button type="button" class="btn-ghost" (click)="clearFilters()">
            <app-icon name="x" [size]="16" /> Clear
          </button>
        }
      </div>

      <!-- Bulk actions -->
      @if (selected().size > 0) {
        <div class="flex flex-wrap items-center justify-between gap-3 border-y border-line bg-accent-soft px-4 py-2.5 text-sm">
          <span><span class="font-semibold">{{ selected().size }}</span> selected</span>
          <div class="flex gap-2">
            <button type="button" class="btn-secondary h-8" (click)="exportSelected()">
              <app-icon name="download" [size]="14" /> Export
            </button>
            @if (access.can('users.delete')) {
              <button type="button" class="btn-secondary h-8 text-bad" (click)="deleting.set(selectedUsers())">
                <app-icon name="trash" [size]="14" /> Delete
              </button>
            }
            <button type="button" class="btn-ghost h-8" (click)="clearSelection()">Deselect</button>
          </div>
        </div>
      }

      @if (users.error(); as err) {
        <app-load-error class="m-4 block" [message]="message(err)" (retry)="users.reload()" />
      }

      <!-- Phones: one card per user -->
      <ul class="divide-y divide-line border-t border-line sm:hidden" [class.opacity-60]="users.isLoading() && result()" aria-label="Users">
        @if (result(); as page) {
          @for (user of page.items; track user.id) {
            <li class="flex items-center gap-1 py-2 pr-4 pl-1">
              <label class="grid size-11 shrink-0 cursor-pointer place-items-center">
                <input
                  type="checkbox"
                  class="checkbox"
                  [attr.aria-label]="'Select ' + user.name"
                  [checked]="selected().has(user.id)"
                  (change)="toggle(user)"
                />
              </label>
              <button type="button" class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-1 text-left" (click)="open.set(user)">
                <app-avatar [name]="user.name" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-medium">{{ user.name }}</span>
                  <span class="block truncate text-xs text-muted">{{ user.company }} · {{ user.country }}</span>
                  <span class="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <app-plan-badge [plan]="user.plan" />
                    <app-user-status-badge [status]="user.status" />
                  </span>
                </span>
                <span class="tabular shrink-0 text-right font-medium">{{ currency(user.mrr) }}</span>
              </button>
            </li>
          } @empty {
            <li class="px-4 py-14 text-center">
              <app-icon name="search" [size]="28" class="text-muted" />
              <p class="mt-3 font-medium">No users match your filters</p>
              <p class="mt-1 text-sm text-muted">Try a different search or clear the filters.</p>
              <button type="button" class="btn-secondary mt-4" (click)="clearFilters()">Clear filters</button>
            </li>
          }
        } @else {
          @for (i of skeletonRows; track i) {
            <li class="p-4"><div class="h-12 animate-pulse rounded-md bg-surface-2"></div></li>
          }
        }
      </ul>

      <!-- Table (from 640px) -->
      <div class="relative hidden overflow-x-auto sm:block" [class.opacity-60]="users.isLoading() && result()">
        <table class="table min-w-[860px]">
          <thead>
            <tr>
              <th class="w-10">
                <input
                  type="checkbox"
                  class="checkbox"
                  aria-label="Select all on this page"
                  [checked]="allOnPageSelected()"
                  [indeterminate]="someOnPageSelected()"
                  (change)="toggleAllOnPage()"
                />
              </th>
              @for (col of columns; track col.label) {
                <th
                  [class]="col.class"
                  [attr.aria-sort]="col.sort ? (sort().field === col.sort ? (sort().direction === 'asc' ? 'ascending' : 'descending') : 'none') : null"
                >
                  @if (col.sort; as field) {
                    <button
                      type="button"
                      class="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap uppercase hover:text-ink"
                      [class.text-ink]="sort().field === field"
                      (click)="toggleSort(field)"
                    >
                      {{ col.label }}
                      <app-icon
                        [name]="sort().field !== field ? 'arrow-up-down' : sort().direction === 'asc' ? 'arrow-up' : 'arrow-down'"
                        [size]="12"
                        [class.opacity-40]="sort().field !== field"
                      />
                    </button>
                  } @else {
                    {{ col.label }}
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @if (result(); as page) {
              @for (user of page.items; track user.id) {
                <tr class="cursor-pointer" (click)="open.set(user)">
                  <td (click)="$event.stopPropagation()">
                    <input
                      type="checkbox"
                      class="checkbox"
                      [attr.aria-label]="'Select ' + user.name"
                      [checked]="selected().has(user.id)"
                      (change)="toggle(user)"
                    />
                  </td>
                  <td>
                    <div class="flex items-center gap-3">
                      <app-avatar [name]="user.name" />
                      <div class="min-w-0">
                        <p class="truncate font-medium">{{ user.name }}</p>
                        <p class="truncate text-xs text-muted">{{ user.email }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="text-ink-2">{{ user.company }}</td>
                  <td><app-plan-badge [plan]="user.plan" /></td>
                  <td><app-user-status-badge [status]="user.status" /></td>
                  <td class="tabular text-right font-medium">{{ currency(user.mrr) }}</td>
                  <td class="text-ink-2">{{ user.country }}</td>
                  <td class="tabular text-ink-2">{{ date(user.signedUpAt) }}</td>
                  <td class="text-ink-2">{{ relative(user.lastActiveAt) }}</td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="9" class="py-16 text-center">
                    <app-icon name="search" [size]="28" class="text-muted" />
                    <p class="mt-3 font-medium">No users match your filters</p>
                    <p class="mt-1 text-sm text-muted">Try a different search or clear the filters.</p>
                    <button type="button" class="btn-secondary mt-4" (click)="clearFilters()">Clear filters</button>
                  </td>
                </tr>
              }
            } @else {
              @for (i of skeletonRows; track i) {
                <tr>
                  <td colspan="9"><div class="h-9 animate-pulse rounded-md bg-surface-2"></div></td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <div class="border-t border-line p-4">
        <app-pagination [(page)]="page" [(pageSize)]="pageSize" [total]="result()?.total ?? 0" />
      </div>
    </div>

    @if (inviting()) {
      <app-invite-user-dialog
        [countries]="result()?.countries ?? ['United States']"
        (invited)="userInvited($event)"
        (closed)="inviting.set(false)"
      />
    }

    @if (open(); as user) {
      <app-user-drawer [user]="user" (closed)="open.set(null)" (edit)="editing.set(user)" (remove)="deleting.set([user])" />
    }

    @if (editing(); as user) {
      <app-edit-user-dialog
        [user]="user"
        [countries]="result()?.countries ?? [user.country]"
        (saved)="userSaved($event)"
        (closed)="editing.set(null)"
      />
    }

    @if (deleting(); as list) {
      <app-delete-users-dialog [users]="list" (deleted)="usersDeleted($event)" (closed)="deleting.set(null)" />
    }
  `,
})
export class UsersPage {
  private readonly api = inject(UsersApi);
  protected readonly access = inject(AccessService);

  protected readonly plans = PLANS;
  protected readonly planIds = PLAN_IDS;
  protected readonly currency = fmt.currency;
  protected readonly date = fmt.date;
  protected readonly relative = fmt.relative;
  protected readonly message = errorMessage;
  protected readonly skeletonRows = Array.from({ length: 8 }, (_, i) => i);

  protected readonly statusTabs: { value: StatusTab; label: string }[] = [
    { value: 'all', label: 'All' },
    ...(Object.entries(USER_STATUS_LABELS) as [UserStatus, string][]).map(([value, label]) => ({ value, label })),
  ];

  protected readonly columns: { label: string; sort?: UserSortField; class?: string }[] = [
    { label: 'Customer', sort: 'name' },
    { label: 'Company' },
    { label: 'Plan', sort: 'plan' },
    { label: 'Status', sort: 'status' },
    { label: 'MRR', sort: 'mrr', class: 'text-right' },
    { label: 'Country' },
    { label: 'Signed up', sort: 'signedUpAt' },
    { label: 'Last active', sort: 'lastActiveAt' },
  ];

  // ── Filter state (initialised from, and mirrored to, the query params) ──
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly initial = parseUsersUrlState(this.route.snapshot.queryParams);

  protected readonly search = signal(this.initial.search);
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: this.initial.search },
  );
  protected readonly plan = signal<PlanId | 'all'>(this.initial.plan);
  protected readonly status = signal<StatusTab>(this.initial.status);
  protected readonly country = signal<string>(this.initial.country);
  protected readonly sort = signal<Sort<UserSortField>>(this.initial.sort);

  /** Sort choices for phones, where the column headers are hidden. */
  protected readonly sortOptions: { value: string; label: string }[] = [
    { value: 'mrr:desc', label: 'MRR, highest first' },
    { value: 'mrr:asc', label: 'MRR, lowest first' },
    { value: 'name:asc', label: 'Name, A–Z' },
    { value: 'signedUpAt:desc', label: 'Newest sign-ups' },
    { value: 'lastActiveAt:desc', label: 'Recently active' },
    { value: 'status:asc', label: 'Status' },
    { value: 'plan:asc', label: 'Plan' },
  ];
  protected readonly sortKey = computed(() => `${this.sort().field}:${this.sort().direction}`);
  protected setSortKey(key: string): void {
    const [field, direction] = key.split(':') as [UserSortField, 'asc' | 'desc'];
    this.sort.set({ field, direction });
  }
  protected readonly pageSize = signal(this.initial.pageSize);
  /** Resets to page 1 whenever a filter, the sort or the page size changes (the first value comes from the URL). */
  protected readonly page = linkedSignal<unknown[], number>({
    source: () => [this.debouncedSearch(), this.plan(), this.status(), this.country(), this.sort(), this.pageSize()],
    computation: (_source, previous) => (previous ? 1 : this.initial.page),
  });

  private readonly query = computed<UserQuery>(() => ({
    search: this.debouncedSearch(),
    plan: this.plan(),
    status: this.status(),
    country: this.country(),
    sort: this.sort(),
    page: this.page(),
    pageSize: this.pageSize(),
  }));

  protected readonly users = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.list(params),
  });

  /** Last successful page, kept while the next one loads. */
  protected readonly result = linkedSignal<UserPage | undefined, UserPage | undefined>({
    source: () => (this.users.hasValue() ? this.users.value() : undefined),
    computation: (next, prev) => next ?? prev?.value,
  });

  protected readonly hasFilters = computed(
    () => !!this.search() || this.plan() !== 'all' || this.country() !== 'all' || this.status() !== 'all',
  );

  constructor() {
    // Key of the params last written or read, so the two directions don't feed back into each other.
    let synced = paramsKey(toUsersQueryParams(this.initial));

    effect(() => {
      const params = toUsersQueryParams(this.query());
      const key = paramsKey(params);
      if (key === synced) return;
      synced = key;
      untracked(() => this.router.navigate([], { relativeTo: this.route, queryParams: params, replaceUrl: true }));
    });

    // Back/forward or a link to /users with different params (e.g. the sidebar entry).
    this.route.queryParams.pipe(takeUntilDestroyed()).subscribe((params) => {
      const state = parseUsersUrlState(params);
      const key = paramsKey(toUsersQueryParams(state));
      if (key === synced) return;
      synced = key;
      this.search.set(state.search);
      this.plan.set(state.plan);
      this.status.set(state.status);
      this.country.set(state.country);
      this.sort.set(state.sort);
      this.pageSize.set(state.pageSize);
      this.page.set(state.page);
    });
  }

  // ── Selection ───────────────────────────────────────────────────────────
  protected readonly selected = signal(new Map<string, AppUser>());
  protected readonly open = signal<AppUser | null>(null);
  protected readonly exporting = signal(false);
  protected readonly inviting = signal(false);
  protected readonly editing = signal<AppUser | null>(null);
  protected readonly deleting = signal<AppUser[] | null>(null);
  protected readonly selectedUsers = () => [...this.selected().values()];
  private readonly toast = inject(ToastService);

  private readonly pageItems = computed(() => this.result()?.items ?? []);
  protected readonly allOnPageSelected = computed(
    () => this.pageItems().length > 0 && this.pageItems().every((u) => this.selected().has(u.id)),
  );
  protected readonly someOnPageSelected = computed(
    () => !this.allOnPageSelected() && this.pageItems().some((u) => this.selected().has(u.id)),
  );

  protected toggle(user: AppUser): void {
    this.selected.update((map) => {
      const next = new Map(map);
      if (next.has(user.id)) next.delete(user.id);
      else next.set(user.id, user);
      return next;
    });
  }

  protected toggleAllOnPage(): void {
    const selectAll = !this.allOnPageSelected();
    this.selected.update((map) => {
      const next = new Map(map);
      for (const u of this.pageItems()) {
        if (selectAll) next.set(u.id, u);
        else next.delete(u.id);
      }
      return next;
    });
  }

  protected clearSelection(): void {
    this.selected.set(new Map());
  }

  protected toggleSort(field: UserSortField): void {
    this.sort.update((s) =>
      s.field === field
        ? { field, direction: s.direction === 'asc' ? 'desc' : 'asc' }
        : { field, direction: field === 'name' ? 'asc' : 'desc' },
    );
  }

  protected userInvited(user: AppUser): void {
    this.inviting.set(false);
    this.toast.success(`Invitation sent to ${user.email}.`);
    this.users.reload();
  }

  protected userSaved(user: AppUser): void {
    this.editing.set(null);
    if (this.open()?.id === user.id) this.open.set(user);
    this.selected.update((map) => (map.has(user.id) ? new Map(map).set(user.id, user) : map));
    this.toast.success(`${user.name} updated.`);
    this.users.reload();
  }

  protected usersDeleted(ids: string[]): void {
    this.deleting.set(null);
    if (this.open() && ids.includes(this.open()!.id)) this.open.set(null);
    this.selected.update((map) => new Map([...map].filter(([id]) => !ids.includes(id))));
    this.toast.success(ids.length === 1 ? 'User deleted.' : `${ids.length} users deleted.`);
    this.users.reload();
  }

  protected clearFilters(): void {
    this.search.set('');
    this.plan.set('all');
    this.status.set('all');
    this.country.set('all');
  }

  protected exportSelected(): void {
    downloadCsv('providentia-users-selected.csv', [...this.selected().values()].map(toCsvRow));
  }

  protected async exportAll(): Promise<void> {
    this.exporting.set(true);
    try {
      const { page: _page, pageSize: _size, ...filters } = this.query();
      const rows = await firstValueFrom(this.api.export(filters));
      downloadCsv('providentia-users.csv', rows.map(toCsvRow));
    } finally {
      this.exporting.set(false);
    }
  }
}

function paramsKey(params: object): string {
  return JSON.stringify(Object.entries(params).sort(([a], [b]) => a.localeCompare(b)));
}

function toCsvRow(u: AppUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    company: u.company,
    plan: u.plan,
    status: u.status,
    seats: u.seats,
    mrr: u.mrr,
    country: u.country,
    signed_up_at: u.signedUpAt,
    last_active_at: u.lastActiveAt,
  };
}
