import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../../../core/api/api.config';
import { ReportsApi } from './reports.api';
import { ReportDefinition, ReportResult, SaveReportRequest, SavedReport } from './reports.models';

/**
 * Expects:
 *   POST   {baseUrl}/reports/run   ReportDefinition → ReportResult
 *   GET    {baseUrl}/reports       → SavedReport[]
 *   POST   {baseUrl}/reports       { name, definition } → SavedReport
 *   PUT    {baseUrl}/reports/:id   { name, definition } → SavedReport
 *   DELETE {baseUrl}/reports/:id
 */
@Injectable()
export class HttpReportsApi extends ReportsApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  run(definition: ReportDefinition): Observable<ReportResult> {
    return this.http.post<ReportResult>(`${this.baseUrl}/reports/run`, definition);
  }

  listSaved(): Observable<SavedReport[]> {
    return this.http.get<SavedReport[]>(`${this.baseUrl}/reports`);
  }

  save({ id, ...body }: SaveReportRequest): Observable<SavedReport> {
    return id
      ? this.http.put<SavedReport>(`${this.baseUrl}/reports/${id}`, body)
      : this.http.post<SavedReport>(`${this.baseUrl}/reports`, body);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/reports/${id}`);
  }
}
