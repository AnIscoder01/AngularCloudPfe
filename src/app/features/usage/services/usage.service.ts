import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UsageService {

  private API_SERVER = '';

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    const msg = error.error instanceof ErrorEvent
      ? error.error.message
      : `Error ${error.status}: ${error.message}`;
    return throwError(() => msg);
  }

  getMyLogs(): Observable<any[]> {
    return this.http.get<any[]>(this.API_SERVER + '/api/usage/my')
      .pipe(catchError(this.handleError));
  }

  getMyTotalMinutes(): Observable<number> {
    return this.http.get<number>(this.API_SERVER + '/api/usage/my/total')
      .pipe(catchError(this.handleError));
  }

  getAllLogs(): Observable<any[]> {
    return this.http.get<any[]>(this.API_SERVER + '/api/usage/all')
      .pipe(catchError(this.handleError));
  }
}
