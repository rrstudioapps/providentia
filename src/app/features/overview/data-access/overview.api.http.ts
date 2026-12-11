import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { OverviewApi } from './overview.api';
import { OverviewData, OverviewRange } from './overview.models';

/** Expects GET {baseUrl}/analytics/overview?range=12m → OverviewData. */
@Injectable()
export class HttpOverviewApi extends OverviewApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getOverview(range: OverviewRange): Observable<OverviewData> {
    return this.http.get<OverviewData>(`${this.baseUrl}/analytics/overview`, { params: { range } });
  }
}
