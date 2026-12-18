import {DOCUMENT} from '@angular/common';
import {inject, Service} from '@angular/core';
import {AuthApi} from './auth-api';
import {HouseholdApi} from './household-api';
import {SessionService} from './session-service';
import {TokenStore} from './token-store';

/** Sign-in lifecycle: Google redirect, token persistence, restore on start and sign-out. */
@Service()
export class AuthSession {
  private readonly api = inject(AuthApi);
  private readonly household = inject(HouseholdApi);
  private readonly session = inject(SessionService);
  private readonly store = inject(TokenStore);
  private readonly location = inject(DOCUMENT).location;

  /** Leaves the app for the Google consent screen. */
  async startGoogleSignIn(): Promise<void> {
    const origin = this.location.origin;
    this.location.assign(
      await this.api.googleSignInUrl(
        `${origin}/auth/callback`,
        `${origin}/login`,
      ),
    );
  }

  /** Development only: signs in with a throwaway user created by the backend. */
  async startDevSignIn(displayName: string): Promise<void> {
    const token = await this.household.createDevSession(displayName);
    await this.start(token);
    await this.store.save(token);
  }

  /** Runs on the callback page after Google redirected back. */
  async completeGoogleSignIn(): Promise<void> {
    const token = await this.api.exchangeSessionToken();
    await this.start(token);
    await this.store.save(token);
  }

  /** Re-uses the stored token at app start; an invalid token is discarded. */
  async restore(): Promise<void> {
    const token = await this.store.load();
    if (token === null) return;
    try {
      await this.start(token);
    } catch {
      await this.store.clear();
    }
  }

  async signOut(): Promise<void> {
    try {
      await this.api.signOut();
    } catch {
      // The local session is dropped even if the server is unreachable.
    }
    this.session.signOut();
    await this.store.clear();
  }

  private async start(token: string): Promise<void> {
    this.session.signIn(token);
    try {
      this.session.setMe(await this.household.me());
    } catch (error) {
      this.session.signOut();
      throw error;
    }
  }
}
