import { Observable } from 'rxjs';
import { OverviewData, OverviewRange } from './overview.models';

/** Contract for the overview dashboard data. Bound in core/api/provide-api.ts. */
export abstract class OverviewApi {
  abstract getOverview(range: OverviewRange): Observable<OverviewData>;
}
