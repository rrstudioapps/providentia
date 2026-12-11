import { Observable } from 'rxjs';
import { ReportDefinition, ReportResult, SaveReportRequest, SavedReport } from './reports.models';

/** Contract for the report builder. Bound in reports.routes.ts. */
export abstract class ReportsApi {
  abstract run(definition: ReportDefinition): Observable<ReportResult>;
  abstract listSaved(): Observable<SavedReport[]>;
  /** Creates the report when `id` is omitted, otherwise updates it. */
  abstract save(request: SaveReportRequest): Observable<SavedReport>;
  abstract remove(id: string): Observable<void>;
}
