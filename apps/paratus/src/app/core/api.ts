import { HttpErrorResponse } from '@angular/common/http';

export const API = '/api/v1';
/** better-auth endpoints (sign-in redirect, sign-out). */
export const AUTH_API = '/api/auth';

/** Maps a failed request to the translation key shown in the error toast. */
export function errorKeyOf(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return 'errors.network';
      case 401:
        return 'errors.unauthorized';
      case 403:
        return 'errors.forbidden';
      case 404:
        return 'errors.notFound';
      case 409:
        return 'errors.conflict';
      case 410:
        return 'errors.inviteExpired';
    }
  }
  return 'errors.generic';
}
