import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { UsersApi } from './users.api';
import { AppUser, InviteUserRequest, UpdateUserRequest, UserPage, UserQuery } from './users.models';

/**
 * Expects:
 *   GET  {baseUrl}/users?search=&plan=&status=&country=&sort=mrr&direction=desc&page=1&pageSize=10 → UserPage
 *   GET  {baseUrl}/users/export?…same filters… → AppUser[]
 *   POST {baseUrl}/users/invitations   InviteUserRequest → AppUser
 */
@Injectable()
export class HttpUsersApi extends UsersApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  list(query: UserQuery): Observable<UserPage> {
    return this.http.get<UserPage>(`${this.baseUrl}/users`, { params: toParams(query) });
  }

  export(query: Omit<UserQuery, 'page' | 'pageSize'>): Observable<AppUser[]> {
    return this.http.get<AppUser[]>(`${this.baseUrl}/users/export`, { params: toParams(query) });
  }

  invite(request: InviteUserRequest): Observable<AppUser> {
    return this.http.post<AppUser>(`${this.baseUrl}/users/invitations`, request);
  }

  update(id: string, changes: UpdateUserRequest): Observable<AppUser> {
    return this.http.patch<AppUser>(`${this.baseUrl}/users/${encodeURIComponent(id)}`, changes);
  }

  delete(ids: string[]): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/users/delete`, { ids });
  }
}

function toParams({ sort, ...filters }: Partial<UserQuery>): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== '' && value !== 'all' && value !== undefined) params = params.set(key, String(value));
  }
  if (sort) params = params.set('sort', sort.field).set('direction', sort.direction);
  return params;
}
