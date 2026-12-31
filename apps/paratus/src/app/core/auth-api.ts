import {HttpClient} from '@angular/common/http';
import {inject, Service} from '@angular/core';
import {sessionResponseSchema} from '@paratus/shared';
import {firstValueFrom} from 'rxjs';
import {z} from 'zod';
import {API, AUTH_API} from './api';

const socialSignInSchema = z.object({ url: z.url() });

/** Typed client for the Google sign-in endpoints of the backend. */
@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);

  /** @returns The Google consent URL; Google redirects through the backend to `callbackUrl`. */
  async googleSignInUrl(
    callbackUrl: string,
    errorCallbackUrl: string,
  ): Promise<string> {
    const body = await firstValueFrom(
      this.http.post<unknown>(`${AUTH_API}/sign-in/social`, {
        provider: 'google',
        callbackURL: callbackUrl,
        errorCallbackURL: errorCallbackUrl,
      }),
    );
    return socialSignInSchema.parse(body).url;
  }

  /** Exchanges the session cookie set by the Google redirect for a bearer token. */
  async exchangeSessionToken(): Promise<string> {
    const body = await firstValueFrom(
      this.http.post<unknown>(`${API}/auth/session-token`, {}),
    );
    return sessionResponseSchema.parse(body).token;
  }

  /** Exchanges the one-time token of the app deep link for a bearer token. */
  async exchangeNativeToken(token: string): Promise<string> {
    const body = await firstValueFrom(
      this.http.post<unknown>(`${API}/auth/native-token`, {token}),
    );
    return sessionResponseSchema.parse(body).token;
  }

  async signOut(): Promise<void> {
    await firstValueFrom(this.http.post(`${AUTH_API}/sign-out`, {}));
  }
}
