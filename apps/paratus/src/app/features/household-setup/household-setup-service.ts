import { Service, inject, signal } from '@angular/core';
import { errorKeyOf } from '../../core/api';
import { HouseholdApi } from '../../core/household-api';
import { inviteTokenOf } from '../../core/invite-link';
import { SessionService } from '../../core/session-service';

@Service()
export class HouseholdSetupService {
  private readonly api = inject(HouseholdApi);
  private readonly session = inject(SessionService);

  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  /** @returns `true` if the household was created. */
  create(name: string): Promise<boolean> {
    return this.run(() => this.api.createHousehold(name));
  }

  /** @param invite Invite link or bare token. @returns `true` if the household was joined. */
  join(invite: string): Promise<boolean> {
    return this.run(() => this.api.acceptInvite(inviteTokenOf(invite)));
  }

  private async run(action: () => Promise<unknown>): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
      this.session.setMe(await this.api.me());
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
