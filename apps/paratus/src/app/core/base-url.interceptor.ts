import {HttpInterceptorFn} from '@angular/common/http';
import {environment} from '../../environments/environment';
import {API, AUTH_API} from './api';

/**
 * Points relative API calls at the backend when the app runs inside Capacitor.
 * Native HTTP sends no `Origin` header, which better-auth rejects, so it is set explicitly,
 * plus a fallback header the backend trusts when native HTTP strips `Origin`.
 */
export const baseUrlInterceptor: HttpInterceptorFn = (request, next) => {
  const isOwnApi =
    request.url.startsWith(API) || request.url.startsWith(AUTH_API);
  if (!isOwnApi || environment.apiBaseUrl === '') {
    return next(request);
  }
  return next(
    request.clone({
      url: environment.apiBaseUrl + request.url,
      setHeaders: {
        Origin: window.location.origin,
        'X-Paratus-Origin': window.location.origin,
      },
    }),
  );
};
