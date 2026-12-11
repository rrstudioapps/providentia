import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AccessService } from '../../../core/auth/access.service';
import { mockForbidden } from '../../../core/mock/mock-access';
import { mockError, mockResponse } from '../../../core/mock/mock-response';
import { storage } from '../../../core/storage/local-storage';
import { ReportsApi } from './reports.api';
import { presetReports, runReport } from './reports.mock-data';
import { ReportDefinition, ReportResult, SaveReportRequest, SavedReport } from './reports.models';

const KEY = 'mock.reports';

/** Computes reports from generated history; saved reports live in localStorage. */
@Injectable()
export class MockReportsApi extends ReportsApi {
  private readonly access = inject(AccessService);

  run(definition: ReportDefinition): Observable<ReportResult> {
    return mockResponse(() => runReport(definition));
  }

  listSaved(): Observable<SavedReport[]> {
    return mockResponse(() => this.read());
  }

  save({ id, name, definition }: SaveReportRequest): Observable<SavedReport> {
    const denied = mockForbidden(this.access, 'reports.write');
    if (denied) return denied;
    const reports = this.read();
    if (id && !reports.some((r) => r.id === id)) return mockError('This report no longer exists.', 404);
    const report: SavedReport = {
      id: id ?? `rpt_${Date.now().toString(36)}`,
      name: name.trim(),
      definition,
      updatedAt: new Date().toISOString(),
    };
    // Most recently saved first.
    this.write([report, ...reports.filter((r) => r.id !== report.id)]);
    return mockResponse(() => report);
  }

  remove(id: string): Observable<void> {
    const denied = mockForbidden(this.access, 'reports.write');
    if (denied) return denied;
    this.write(this.read().filter((r) => r.id !== id));
    return mockResponse(() => undefined);
  }

  private read(): SavedReport[] {
    return storage.get<SavedReport[] | null>(KEY, null) ?? presetReports();
  }

  private write(reports: SavedReport[]): void {
    storage.set(KEY, reports);
  }
}
