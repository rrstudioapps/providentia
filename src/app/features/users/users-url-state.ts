import { Params } from '@angular/router';
import { Sort } from '../../core/models/page';
import { PLAN_IDS, PlanId } from '../../core/models/plan';
import { USER_STATUS_LABELS, UserQuery, UserSortField, UserStatus } from './data-access/users.models';

/** The users table state that lives in the URL, so filtered views can be bookmarked and shared. */
export type UsersUrlState = UserQuery;

export const USERS_URL_DEFAULTS: UsersUrlState = {
  search: '',
  plan: 'all',
  status: 'all',
  country: 'all',
  sort: { field: 'mrr', direction: 'desc' },
  page: 1,
  pageSize: 10,
};

const SORT_FIELDS: readonly UserSortField[] = ['name', 'plan', 'status', 'mrr', 'signedUpAt', 'lastActiveAt'];
const PAGE_SIZES = [10, 25, 50];

/** Reads the state from query params, falling back to the default for anything missing or invalid. */
export function parseUsersUrlState(params: Params): UsersUrlState {
  const d = USERS_URL_DEFAULTS;
  const str = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '');
  const int = (key: string) => Number.parseInt(str(key), 10);

  const plan = str('plan') as PlanId;
  const status = str('status') as UserStatus;
  const rawSort = str('sort');
  const sortField = rawSort.replace(/^-/, '') as UserSortField;
  const page = int('page');
  const pageSize = int('size');

  return {
    search: str('q').trim(),
    plan: PLAN_IDS.includes(plan) ? plan : d.plan,
    status: status in USER_STATUS_LABELS ? status : d.status,
    country: str('country') || d.country,
    sort: SORT_FIELDS.includes(sortField)
      ? { field: sortField, direction: rawSort.startsWith('-') ? 'desc' : 'asc' }
      : d.sort,
    page: page > 0 ? page : d.page,
    pageSize: PAGE_SIZES.includes(pageSize) ? pageSize : d.pageSize,
  };
}

/** Writes the state as query params, leaving defaults out to keep the URL short. */
export function toUsersQueryParams(state: UsersUrlState): Params {
  const d = USERS_URL_DEFAULTS;
  const sortParam = (s: Sort<UserSortField>) => (s.direction === 'desc' ? '-' : '') + s.field;
  const sort = sortParam(state.sort);
  const params: Params = {
    q: state.search.trim() || null,
    plan: state.plan !== d.plan ? state.plan : null,
    status: state.status !== d.status ? state.status : null,
    country: state.country !== d.country ? state.country : null,
    sort: sort !== sortParam(d.sort) ? sort : null,
    page: state.page !== d.page ? String(state.page) : null,
    size: state.pageSize !== d.pageSize ? String(state.pageSize) : null,
  };
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== null));
}
