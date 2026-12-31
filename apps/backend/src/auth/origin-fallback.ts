import type {IncomingMessage, ServerResponse} from 'node:http';

export const ORIGIN_FALLBACK_HEADER = 'x-paratus-origin';

/**
 * Native HTTP clients may drop the `Origin` header that better-auth requires.
 * Restores it from a fallback header, but only for trusted origins.
 */
export function originFallback(trustedOrigins: string[]) {
  return (req: IncomingMessage, _res: ServerResponse, next: () => void): void => {
    const fallback = req.headers[ORIGIN_FALLBACK_HEADER];
    if (!req.headers.origin && typeof fallback === 'string' && trustedOrigins.includes(fallback)) {
      req.headers.origin = fallback;
    }
    next();
  };
}
