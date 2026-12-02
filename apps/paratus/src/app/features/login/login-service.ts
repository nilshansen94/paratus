import { inject, Service, signal } from '@angular/core';
import { errorKeyOf } from '../../core/api';
import { HouseholdApi } from '../../core/household-api';
import { SessionService } from '../../core/session-service';

@Service()
export class LoginService {
  private readonly api = inject(HouseholdApi);
  private readonly session = inject(SessionService);

  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  /** Signs in through the development session endpoint; replaced by Google sign-in. @returns `true` if signed in. */
  async signIn(): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      const token = await this.api.createDevSession('Paratus user');
      this.session.signIn(token);
      this.session.setMe(await this.api.me());
      return true;
    } catch (error) {
      this.session.signOut();
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
