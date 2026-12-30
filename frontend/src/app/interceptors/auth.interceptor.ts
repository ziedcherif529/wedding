import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { EMPTY, catchError, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isApi = req.url.startsWith(environment.apiUrl);
  const isAuthEndpoint = req.url.includes('/auth/login') || req.url.includes('/auth/refresh');
  const token = auth.getToken();

  const forceLogout = () => {
    auth.logout();
    if (!router.url.startsWith('/login')) {
      router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
    }
  };

  const withAuth = isApi && !isAuthEndpoint && token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(withAuth).pipe(
    catchError((err: HttpErrorResponse) => {
      if (!isApi || err.status !== 401 || isAuthEndpoint) return throwError(() => err);
      return auth.refreshAccessToken().pipe(
        catchError(() => {
          forceLogout();
          return EMPTY;
        }),
        switchMap((newToken) => next(req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } })).pipe(
          catchError((retryErr: HttpErrorResponse) => {
            if (retryErr.status === 401) {
              forceLogout();
              return EMPTY;
            }
            return throwError(() => retryErr);
          })
        ))
      );
    })
  );
};
