import { Observable } from 'rxjs';
import { AppUser, InviteUserRequest, UpdateUserRequest, UserPage, UserQuery } from './users.models';

/** Contract for the users list. Filtering, sorting and paging happen server side. */
export abstract class UsersApi {
  abstract list(query: UserQuery): Observable<UserPage>;
  /** All users matching the filters (ignores paging) — used by CSV export. */
  abstract export(query: Omit<UserQuery, 'page' | 'pageSize'>): Observable<AppUser[]>;
  /** Creates the account on a trial and emails the invitation. */
  abstract invite(request: InviteUserRequest): Observable<AppUser>;
  /** Updates an account and returns it; 409 if the email belongs to another account. */
  abstract update(id: string, changes: UpdateUserRequest): Observable<AppUser>;
  /** Deletes one or more accounts. */
  abstract delete(ids: string[]): Observable<void>;
}
