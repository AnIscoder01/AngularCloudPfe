import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PaymentService {

  private API_SERVER = '';

  constructor(private http: HttpClient) {}

  private handleError(error: HttpErrorResponse) {
    const msg = error.error instanceof ErrorEvent
      ? error.error.message
      : `Error ${error.status}: ${error.message}`;
    return throwError(() => msg);
  }

  upgradeFree(): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/payment/upgrade-free', {})
      .pipe(catchError(this.handleError));
  }

  downgradeFree(): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/payment/downgrade-free', {})
      .pipe(catchError(this.handleError));
  }

  createCheckout(): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(this.API_SERVER + '/api/payment/create-checkout', {})
      .pipe(catchError(this.handleError));
  }

  upgradeAfterPayment(sessionId: string): Observable<any> {
    return this.http.post(this.API_SERVER + '/api/payment/upgrade-after-payment', { sessionId })
      .pipe(catchError(this.handleError));
  }
}
