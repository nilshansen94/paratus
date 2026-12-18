import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API, AUTH_API } from './api';
import { SessionService } from './session-service';

/** Sends the bearer token to the API and returns to the login page when it is rejected. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const token = session.token();
  const isOwnApi =
    request.url.startsWith(API) || request.url.startsWith(AUTH_API);
  if (!isOwnApi || token === null) {
    return next(request);
  }
  return next(
    request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }),
  ).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        session.signOut();
        void router.navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
