import {DOCUMENT} from '@angular/common';
import {inject, Service} from '@angular/core';
import {environment} from '../../environments/environment';
import {AuthApi} from './auth-api';
import {HouseholdApi} from './household-api';
import {NativeSignIn} from './native-sign-in';
import {SessionService} from './session-service';
import {TokenStore} from './token-store';

/** Sign-in lifecycle: Google redirect, token persistence, restore on start and sign-out. */
@Service()
export class AuthSession {
  private readonly api = inject(AuthApi);
  private readonly household = inject(HouseholdApi);
  private readonly session = inject(SessionService);
  private readonly store = inject(TokenStore);
  private readonly native = inject(NativeSignIn);
  private readonly location = inject(DOCUMENT).location;

  /**
   * Web: leaves the app for the Google consent screen.
   * Native: signs in through the system browser and a deep link.
   * @returns `true` if the user is already signed in, `false` if the page is being redirected.
   */
  async startGoogleSignIn(): Promise<boolean> {
    if (this.native.isNative) {
      await this.signInNatively();
      return true;
    }
    const origin = this.location.origin;
    this.location.assign(
      await this.api.googleSignInUrl(
        `${origin}/auth/callback`,
        `${origin}/login`,
      ),
    );
    return false;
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

  private async signInNatively(): Promise<void> {
    const callback = `${environment.apiBaseUrl}/api/v1/auth/native-callback`;
    const googleUrl = await this.api.googleSignInUrl(
      callback,
      `${callback}?error=sign_in_failed`,
    );
    const oneTimeToken = await this.native.authenticate(googleUrl);
    const token = await this.api.exchangeNativeToken(oneTimeToken);
    await this.start(token);
    await this.store.save(token);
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
