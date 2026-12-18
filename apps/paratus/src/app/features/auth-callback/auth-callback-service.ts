import { inject, Service, signal } from '@angular/core';
import { errorKeyOf } from '../../core/api';
import { AuthSession } from '../../core/auth-session';

@Service()
export class AuthCallbackService {
  private readonly auth = inject(AuthSession);
  private readonly errorState = signal<string | null>(null);

  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  /** @returns `true` if the user is signed in. */
  async complete(): Promise<boolean> {
    try {
      await this.auth.completeGoogleSignIn();
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    }
  }
}
