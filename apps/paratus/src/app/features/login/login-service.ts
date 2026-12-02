import { inject, Service, signal } from '@angular/core';
import { errorKeyOf } from '../../core/api';
import { AuthSession } from '../../core/auth-session';

@Service()
export class LoginService {
  private readonly auth = inject(AuthSession);

  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  /** Redirects to Google; the app is left on success. */
  async signIn(): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await this.auth.startGoogleSignIn();
    } catch (error) {
      this.loadingState.set(false);
      this.errorState.set(errorKeyOf(error));
    }
  }

  /** Google or the backend rejected the sign-in and redirected back to the login. */
  reportFailure(): void {
    this.errorState.set('errors.generic');
  }
}
