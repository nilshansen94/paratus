import {inject, Service, signal} from '@angular/core';
import {errorDetailOf, errorKeyOf} from '../../core/api';
import {AuthSession} from '../../core/auth-session';
import {SignInCancelledError} from '../../core/native-sign-in';

@Service()
export class LoginService {
  private readonly auth = inject(AuthSession);

  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  private readonly detailState = signal<string | null>(null);
  /** Technical cause of the last failure, `null` if none. */
  readonly detail = this.detailState.asReadonly();

  /** Development sign-in; @returns `true` if the user is signed in. */
  async devSignIn(): Promise<boolean> {
    this.errorState.set(null);
    this.detailState.set(null);
    this.loadingState.set(true);
    try {
      await this.auth.startDevSignIn('Dev');
      return true;
    } catch (error) {
      this.fail(error);
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }

  /** Google sign-in; @returns `true` if the user is signed in (`false`: redirected, failed or cancelled). */
  async signIn(): Promise<boolean> {
    this.errorState.set(null);
    this.detailState.set(null);
    this.loadingState.set(true);
    try {
      const signedIn = await this.auth.startGoogleSignIn();
      if (signedIn) this.loadingState.set(false);
      return signedIn;
    } catch (error) {
      this.loadingState.set(false);
      if (!(error instanceof SignInCancelledError)) this.fail(error);
      return false;
    }
  }

  private fail(error: unknown): void {
    this.detailState.set(errorDetailOf(error));
    this.errorState.set(errorKeyOf(error));
  }

  /** Google or the backend rejected the sign-in and redirected back to the login. */
  reportFailure(reason: string | null): void {
    this.detailState.set(reason);
    this.errorState.set('errors.generic');
  }
}
