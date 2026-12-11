import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { useInstantMocks } from '../../../../testing/mock-latency';
import { signInForTest } from '../../../../testing/session';
import { AccessService } from '../../../core/auth/access.service';
import { MockReportsApi } from './reports.api.mock';
import { DEFAULT_REPORT } from './reports.models';

describe('MockReportsApi', () => {
  useInstantMocks();
  let api: MockReportsApi;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [MockReportsApi, signInForTest('owner')] });
    api = TestBed.inject(MockReportsApi);
  });

  it('starts with preset reports', async () => {
    const reports = await firstValueFrom(api.listSaved());
    expect(reports.map((r) => r.name)).toContain('MRR by plan');
  });

  it('creates, updates and deletes reports', async () => {
    const created = await firstValueFrom(api.save({ name: '  Board deck  ', definition: DEFAULT_REPORT }));
    expect(created.name).toBe('Board deck');
    expect((await firstValueFrom(api.listSaved()))[0].id).toBe(created.id);

    const updated = await firstValueFrom(
      api.save({ id: created.id, name: 'Board deck v2', definition: { ...DEFAULT_REPORT, range: '24m' } }),
    );
    expect(updated.id).toBe(created.id);
    const afterUpdate = await firstValueFrom(api.listSaved());
    expect(afterUpdate.filter((r) => r.id === created.id)).toHaveLength(1);
    expect(afterUpdate[0].definition.range).toBe('24m');

    await firstValueFrom(api.remove(created.id));
    expect((await firstValueFrom(api.listSaved())).some((r) => r.id === created.id)).toBe(false);
  });

  it('refuses to update a report that no longer exists', async () => {
    const error = await firstValueFrom(api.save({ id: 'rpt_missing', name: 'x', definition: DEFAULT_REPORT })).catch((e) => e);
    expect(error.status).toBe(404);
  });

  it('a viewer can run and list reports but not save or delete them', async () => {
    const [preset] = await firstValueFrom(api.listSaved());
    TestBed.inject(AccessService).setPreview('viewer');
    const status = (call: Promise<unknown>) => call.then(() => 0, (e: { status: number }) => e.status);

    expect(await status(firstValueFrom(api.save({ name: 'Nope', definition: DEFAULT_REPORT })))).toBe(403);
    expect(await status(firstValueFrom(api.save({ id: preset.id, name: 'Renamed', definition: DEFAULT_REPORT })))).toBe(403);
    expect(await status(firstValueFrom(api.remove(preset.id)))).toBe(403);
    expect(await status(firstValueFrom(api.run(DEFAULT_REPORT)))).toBe(0);
    expect((await firstValueFrom(api.listSaved())).some((r) => r.id === preset.id)).toBe(true);
  });
});
