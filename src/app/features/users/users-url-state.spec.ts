import { USERS_URL_DEFAULTS, parseUsersUrlState, toUsersQueryParams } from './users-url-state';

describe('users URL state', () => {
  it('leaves defaults out of the URL', () => {
    expect(toUsersQueryParams(USERS_URL_DEFAULTS)).toEqual({});
  });

  it('round-trips a filtered view', () => {
    const state = {
      search: 'acme',
      plan: 'scale' as const,
      status: 'churned' as const,
      country: 'Italy',
      sort: { field: 'name' as const, direction: 'asc' as const },
      page: 3,
      pageSize: 25,
    };
    const params = toUsersQueryParams(state);
    expect(params).toEqual({ q: 'acme', plan: 'scale', status: 'churned', country: 'Italy', sort: 'name', page: '3', size: '25' });
    expect(parseUsersUrlState(params)).toEqual(state);
  });

  it('falls back to defaults for invalid values', () => {
    expect(parseUsersUrlState({ plan: 'gold', status: 'gone', sort: '-password', page: '-2', size: '7' })).toEqual(
      USERS_URL_DEFAULTS,
    );
  });

  it('keeps a descending sort on a non-default field', () => {
    expect(parseUsersUrlState({ sort: '-signedUpAt' }).sort).toEqual({ field: 'signedUpAt', direction: 'desc' });
    expect(toUsersQueryParams({ ...USERS_URL_DEFAULTS, sort: { field: 'mrr', direction: 'asc' } })).toEqual({ sort: 'mrr' });
  });
});
