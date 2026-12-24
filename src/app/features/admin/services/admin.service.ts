import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable, throwError } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminService {

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    const msg = error.error instanceof ErrorEvent
      ? error.error.message
      : `Error ${error.status}: ${error.message}`;
    return throwError(() => msg);
  }

  getStats(): Observable<any> {
    return this.http.get('/api/admin/stats').pipe(catchError(this.handleError));
  }

  getUserList(): Observable<any> {
    return this.http.get('/api/users').pipe(catchError(this.handleError));
  }

  getUsersNumber(): Observable<any> {
    return this.http.get('/api/nbrusers').pipe(catchError(this.handleError));
  }

  upgradePlan(id: number, plan: string): Observable<any> {
    return this.http.put(`/api/users/${id}/plan`, { plan }).pipe(catchError(this.handleError));
  }

  deleteUser(id: number): Observable<any> {
    return this.http.delete(`/api/deleteuser/${id}`).pipe(catchError(this.handleError));
  }

  getAllLogs(): Observable<any[]> {
    return this.http.get<any>('/api/usage/all?size=200').pipe(
      map(res => res?.content ?? res),
      catchError(this.handleError)
    );
  }
}
