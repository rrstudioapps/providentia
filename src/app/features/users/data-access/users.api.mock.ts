import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccessService } from '../../../core/auth/access.service';
import { mockForbidden } from '../../../core/mock/mock-access';
import { mockError, mockResponse } from '../../../core/mock/mock-response';
import { PLAN_IDS } from '../../../core/models/plan';
import { storage } from '../../../core/storage/local-storage';
import { UsersApi } from './users.api';
import { buildUsers } from './users.mock-data';
import { AppUser, InviteUserRequest, UpdateUserRequest, UserPage, UserQuery, UserStatus } from './users.models';

const STATUS_ORDER: UserStatus[] = ['active', 'trialing', 'past_due', 'churned'];

const INVITED_KEY = 'mock.invitedUsers';
const EDITS_KEY = 'mock.userEdits';
const DELETED_KEY = 'mock.deletedUsers';

/** Emulates a server that filters, sorts and paginates an in-memory dataset. */
@Injectable()
export class MockUsersApi extends UsersApi {
  private readonly access = inject(AccessService);

  /**
   * Seeded demo users plus the ones invited in this browser, with this browser's edits and
   * deletions applied (all persisted in localStorage, so the demo survives a reload).
   */
  private users = this.load();

  private load(): AppUser[] {
    const edits = storage.get<Record<string, UpdateUserRequest>>(EDITS_KEY, {});
    const deleted = new Set(storage.get<string[]>(DELETED_KEY, []));
    return [...storage.get<AppUser[]>(INVITED_KEY, []), ...buildUsers()]
      .filter((u) => !deleted.has(u.id))
      .map((u) => (edits[u.id] ? applyEdit(u, edits[u.id]) : u));
  }

  list(query: UserQuery): Observable<UserPage> {
    return mockResponse(() => {
      // Status counts ignore the status filter itself so every tab shows its own total.
      const base = this.filter({ ...query, status: 'all' });
      const statusCounts = { all: base.length, active: 0, trialing: 0, past_due: 0, churned: 0 };
      for (const u of base) statusCounts[u.status]++;

      const filtered = this.sort(query.status === 'all' ? base : base.filter((u) => u.status === query.status), query);
      const start = (query.page - 1) * query.pageSize;
      return {
        items: filtered.slice(start, start + query.pageSize),
        total: filtered.length,
        page: query.page,
        pageSize: query.pageSize,
        statusCounts,
        countries: [...new Set(this.users.map((u) => u.country))].sort(),
      };
    });
  }

  export(query: Omit<UserQuery, 'page' | 'pageSize'>): Observable<AppUser[]> {
    return mockResponse(() => this.sort(this.filter(query), query));
  }

  invite(request: InviteUserRequest): Observable<AppUser> {
    const denied = mockForbidden(this.access, 'users.write');
    if (denied) return denied;
    const email = request.email.trim().toLowerCase();
    if (this.users.some((u) => u.email.toLowerCase() === email)) {
      return mockError('A user with this email already exists.', 409);
    }
    return mockResponse(() => {
      const now = new Date().toISOString();
      const user: AppUser = {
        ...request,
        id: `usr_${Date.now().toString(36)}`,
        email,
        status: 'trialing',
        seats: 1,
        mrr: 0,
        signedUpAt: now,
        lastActiveAt: now,
      };
      storage.set(INVITED_KEY, [user, ...storage.get<AppUser[]>(INVITED_KEY, [])]);
      this.users = [user, ...this.users];
      return user;
    });
  }

  update(id: string, changes: UpdateUserRequest): Observable<AppUser> {
    const denied = mockForbidden(this.access, 'users.write');
    if (denied) return denied;
    const current = this.users.find((u) => u.id === id);
    if (!current) return mockError('This user no longer exists.', 404);
    const email = changes.email?.trim().toLowerCase();
    if (email && this.users.some((u) => u.id !== id && u.email.toLowerCase() === email)) {
      return mockError('Another user already has this email.', 409);
    }
    return mockResponse(() => {
      const edits = storage.get<Record<string, UpdateUserRequest>>(EDITS_KEY, {});
      const merged = { ...edits[id], ...changes, ...(email ? { email } : {}) };
      storage.set(EDITS_KEY, { ...edits, [id]: merged });
      const updated = applyEdit(current, merged);
      this.users = this.users.map((u) => (u.id === id ? updated : u));
      return updated;
    });
  }

  delete(ids: string[]): Observable<void> {
    const denied = mockForbidden(this.access, 'users.delete');
    if (denied) return denied;
    return mockResponse(() => {
      const gone = new Set(ids);
      storage.set(DELETED_KEY, [...new Set([...storage.get<string[]>(DELETED_KEY, []), ...ids])]);
      this.users = this.users.filter((u) => !gone.has(u.id));
    });
  }

  private filter(q: Pick<UserQuery, 'search' | 'plan' | 'status' | 'country'>): AppUser[] {
    const term = q.search.trim().toLowerCase();
    return this.users.filter(
      (u) =>
        (q.plan === 'all' || u.plan === q.plan) &&
        (q.status === 'all' || u.status === q.status) &&
        (q.country === 'all' || u.country === q.country) &&
        (!term || `${u.name} ${u.email} ${u.company}`.toLowerCase().includes(term)),
    );
  }

  private sort(list: AppUser[], { sort }: Pick<UserQuery, 'sort'>): AppUser[] {
    const dir = sort.direction === 'asc' ? 1 : -1;
    const key = (u: AppUser): string | number => {
      switch (sort.field) {
        case 'plan':
          return PLAN_IDS.indexOf(u.plan);
        case 'status':
          return STATUS_ORDER.indexOf(u.status);
        case 'name':
          return u.name.toLowerCase();
        default:
          return u[sort.field];
      }
    };
    return [...list].sort((a, b) => (key(a) > key(b) ? dir : key(a) < key(b) ? -dir : 0));
  }
}

/** Accounts that are not paying (trial, churned) have no MRR. */
function applyEdit(user: AppUser, changes: UpdateUserRequest): AppUser {
  const next = { ...user, ...changes };
  return next.status === 'trialing' || next.status === 'churned' ? { ...next, mrr: 0 } : next;
}
