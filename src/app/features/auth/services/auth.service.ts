import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private API_SERVER = '';

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    const msg = error.error instanceof ErrorEvent
      ? error.error.message
      : `Error ${error.status}: ${error.message}`;
    return throwError(() => msg);
  }

  login(username: string, password: string): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/auth/signin', { username, password })
      .pipe(catchError(this.handleError));
  }

  register(payload: { username: string; email: string; password: string; role: string[] }): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/auth/signup', payload)
      .pipe(catchError(this.handleError));
  }
}
