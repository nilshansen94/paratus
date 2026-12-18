import {HttpErrorResponse} from '@angular/common/http';

export const API = '/api/v1';
/** better-auth endpoints (sign-in redirect, sign-out). */
export const AUTH_API = '/api/auth';

const BODY_LIMIT = 300;

/** Technical description of a failed request for the login screen; also logged for remote debugging. */
export function errorDetailOf(error: unknown): string {
  console.error(error);
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error
      ? `${error.name}: ${error.message}`
      : String(error);
  }
  const lines = [
    error.message,
    `status ${error.status} ${error.statusText}`.trim(),
  ];
  if (error.error instanceof ProgressEvent) {
    lines.push(`event: ${error.error.type}`);
  } else if (error.error !== null && error.error !== undefined) {
    const body =
      typeof error.error === 'string'
        ? error.error
        : JSON.stringify(error.error);
    lines.push(`body: ${body.slice(0, BODY_LIMIT)}`);
  }
  lines.push(
    `origin ${globalThis.location?.origin}, online ${globalThis.navigator?.onLine}`,
  );
  return lines.join('\n');
}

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
