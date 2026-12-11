import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { mockResponse } from '../../../core/mock/mock-response';
import { OverviewApi } from './overview.api';
import { buildOverview } from './overview.mock-data';
import { OverviewData, OverviewRange } from './overview.models';

@Injectable()
export class MockOverviewApi extends OverviewApi {
  getOverview(range: OverviewRange): Observable<OverviewData> {
    return mockResponse(() => buildOverview(range));
  }
}
