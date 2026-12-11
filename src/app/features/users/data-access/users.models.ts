import { Page, Sort } from '../../../core/models/page';
import { PlanId } from '../../../core/models/plan';

export type UserStatus = 'active' | 'trialing' | 'past_due' | 'churned';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  company: string;
  plan: PlanId;
  status: UserStatus;
  seats: number;
  mrr: number;
  country: string;
  signedUpAt: string;
  lastActiveAt: string;
}

/** A new customer account, created on a free trial of the chosen plan. */
export interface InviteUserRequest {
  name: string;
  email: string;
  company: string;
  plan: PlanId;
  country: string;
}

export type UserSortField = 'name' | 'plan' | 'status' | 'mrr' | 'signedUpAt' | 'lastActiveAt';

export interface UserQuery {
  search: string;
  plan: PlanId | 'all';
  status: UserStatus | 'all';
  country: string | 'all';
  sort: Sort<UserSortField>;
  page: number;
  pageSize: number;
}

export interface UserPage extends Page<AppUser> {
  /** Count per status for the current search/plan/country filters (for the status tabs). */
  statusCounts: Record<UserStatus | 'all', number>;
  /** Available values for the country filter. */
  countries: string[];
}

export const USER_STATUS_LABELS: Record<UserStatus, string> = {
  active: 'Active',
  trialing: 'Trialing',
  past_due: 'Past due',
  churned: 'Churned',
};

/** Fields an admin can change on an account (PATCH /users/:id). MRR comes from billing. */
export type UpdateUserRequest = Partial<Pick<AppUser, 'name' | 'email' | 'company' | 'plan' | 'status' | 'seats' | 'country'>>;
