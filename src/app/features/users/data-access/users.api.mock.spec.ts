import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { storage } from '../../../core/storage/local-storage';
import { useInstantMocks } from '../../../../testing/mock-latency';
import { signInForTest } from '../../../../testing/session';
import { AccessService } from '../../../core/auth/access.service';
import { MockUsersApi } from './users.api.mock';
import { UserQuery } from './users.models';

const query = (changes: Partial<UserQuery> = {}): UserQuery => ({
  search: '',
  plan: 'all',
  status: 'all',
  country: 'all',
  sort: { field: 'signedUpAt', direction: 'desc' },
  page: 1,
  pageSize: 10,
  ...changes,
});

describe('MockUsersApi', () => {
  useInstantMocks();
  let api: MockUsersApi;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [MockUsersApi, signInForTest('owner')] });
    api = TestBed.inject(MockUsersApi);
  });

  describe('permissions', () => {
    const status = (call: Promise<unknown>) => call.then(() => 0, (e: { status: number }) => e.status);
    const request = { name: 'Zed', company: 'Zed Co', email: 'zed@example.com', plan: 'growth' as const, country: 'Italy' };

    it('a member can invite and edit but not delete', async () => {
      TestBed.inject(AccessService).setPreview('member');
      expect(await status(firstValueFrom(api.invite(request)))).toBe(0);
      const first = (await firstValueFrom(api.list(query()))).items[0];
      expect(await status(firstValueFrom(api.update(first.id, { name: 'Renamed' })))).toBe(0);
      expect(await status(firstValueFrom(api.delete([first.id])))).toBe(403);
    });

    it('a viewer gets 403 on invite, update and delete', async () => {
      const first = (await firstValueFrom(api.list(query()))).items[0];
      TestBed.inject(AccessService).setPreview('viewer');
      expect(await status(firstValueFrom(api.invite(request)))).toBe(403);
      expect(await status(firstValueFrom(api.update(first.id, { name: 'x' })))).toBe(403);
      expect(await status(firstValueFrom(api.delete([first.id])))).toBe(403);
      // Reading stays allowed.
      expect((await firstValueFrom(api.list(query()))).items.length).toBeGreaterThan(0);
    });
  });

  it('paginates', async () => {
    const first = await firstValueFrom(api.list(query()));
    const second = await firstValueFrom(api.list(query({ page: 2 })));
    expect(first.items).toHaveLength(10);
    expect(first.total).toBeGreaterThan(20);
    expect(second.items[0].id).not.toBe(first.items[0].id);
  });

  it('filters by plan and status', async () => {
    const page = await firstValueFrom(api.list(query({ plan: 'scale', status: 'active', pageSize: 500 })));
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((u) => u.plan === 'scale' && u.status === 'active')).toBe(true);
  });

  it('counts statuses independently of the status filter', async () => {
    const all = await firstValueFrom(api.list(query()));
    const churned = await firstValueFrom(api.list(query({ status: 'churned' })));
    expect(churned.statusCounts).toEqual(all.statusCounts);
    expect(churned.total).toBe(all.statusCounts.churned);
    const { all: total, ...byStatus } = all.statusCounts;
    expect(Object.values(byStatus).reduce((a, b) => a + b, 0)).toBe(total);
  });

  it('searches name, email and company case-insensitively', async () => {
    const [someone] = (await firstValueFrom(api.list(query()))).items;
    const term = someone.company.toUpperCase();
    const result = await firstValueFrom(api.list(query({ search: term, pageSize: 500 })));
    expect(result.items.some((u) => u.id === someone.id)).toBe(true);
    expect(result.items.every((u) => `${u.name} ${u.email} ${u.company}`.toLowerCase().includes(term.toLowerCase()))).toBe(true);
  });

  it('sorts by MRR in both directions', async () => {
    const asc = (await firstValueFrom(api.list(query({ sort: { field: 'mrr', direction: 'asc' }, pageSize: 50 })))).items;
    const desc = (await firstValueFrom(api.list(query({ sort: { field: 'mrr', direction: 'desc' }, pageSize: 50 })))).items;
    expect(asc.map((u) => u.mrr)).toEqual([...asc.map((u) => u.mrr)].sort((a, b) => a - b));
    expect(desc.map((u) => u.mrr)).toEqual([...desc.map((u) => u.mrr)].sort((a, b) => b - a));
  });

  it('exports every matching user, ignoring paging', async () => {
    const page = await firstValueFrom(api.list(query({ plan: 'growth' })));
    const exported = await firstValueFrom(api.export({ ...query({ plan: 'growth' }) }));
    expect(exported).toHaveLength(page.total);
  });

  describe('editing and deleting', () => {
    beforeEach(() => ['mock.userEdits', 'mock.deletedUsers', 'mock.invitedUsers'].forEach((k) => storage.remove(k)));
    afterEach(() => ['mock.userEdits', 'mock.deletedUsers', 'mock.invitedUsers'].forEach((k) => storage.remove(k)));

    const firstUser = async (a = api) => (await firstValueFrom(a.list(query()))).items[0];

    it('updates a user and keeps the change after a reload', async () => {
      const user = await firstUser();
      const updated = await firstValueFrom(api.update(user.id, { name: 'Renamed Person', plan: 'scale' }));
      expect(updated).toMatchObject({ id: user.id, name: 'Renamed Person', plan: 'scale' });

      const reloaded = TestBed.runInInjectionContext(() => new MockUsersApi()); // a new page load reads localStorage again
      const again = (await firstValueFrom(reloaded.list(query({ search: 'Renamed Person' })))).items;
      expect(again.map((u) => u.id)).toEqual([user.id]);
    });

    it('clears the MRR of accounts that stop paying', async () => {
      const paying = (await firstValueFrom(api.list(query({ status: 'active' })))).items[0];
      const churned = await firstValueFrom(api.update(paying.id, { status: 'churned' }));
      expect(churned.mrr).toBe(0);
    });

    it("refuses another user's email", async () => {
      const [a, b] = (await firstValueFrom(api.list(query()))).items;
      await expect(firstValueFrom(api.update(a.id, { email: b.email.toUpperCase() }))).rejects.toMatchObject({ status: 409 });
    });

    it('deletes users, also after a reload', async () => {
      const before = await firstValueFrom(api.list(query()));
      const ids = before.items.slice(0, 2).map((u) => u.id);
      await firstValueFrom(api.delete(ids));

      const after = await firstValueFrom(TestBed.runInInjectionContext(() => new MockUsersApi()).list(query()));
      expect(after.total).toBe(before.total - 2);
      expect(after.items.some((u) => ids.includes(u.id))).toBe(false);
    });
  });
});

