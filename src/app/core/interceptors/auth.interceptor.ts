import { HttpInterceptorFn, HttpErrorResponse, HttpRequest, HttpHandlerFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { SessionDialogService } from '../services/session-dialog.service';
import { HttpClient } from '@angular/common/http';

let isRefreshing = false;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router          = inject(Router);
  const sessionDialog   = inject(SessionDialogService);
  const http            = inject(HttpClient);

  const isAuthRequest = req.url.includes('/api/auth/');
  if (isAuthRequest) return next(req);

  const token = localStorage.getItem('token');
  if (token && token !== 'undefined') {
    req = addToken(req, token);
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || req.url.includes('/vmware/')) {
        return throwError(() => error);
      }

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken || isRefreshing) {
        sessionDialog.show();
        return throwError(() => error);
      }

      isRefreshing = true;
      return http.post<{ token: string }>('http://localhost:9000/api/auth/refresh', { refreshToken }).pipe(
        switchMap(res => {
          isRefreshing = false;
          localStorage.setItem('token', res.token);
          return next(addToken(req, res.token));
        }),
        catchError(refreshError => {
          isRefreshing = false;
          localStorage.clear();
          router.navigate(['/login']);
          return throwError(() => refreshError);
        })
      );
    })
  );
};

function addToken(req: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}
