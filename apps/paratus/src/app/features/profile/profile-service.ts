import { computed, inject, Service, signal } from '@angular/core';
import { Member } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { HouseholdApi } from '../../core/household-api';
import { SessionService } from '../../core/session-service';

@Service()
export class ProfileService {
  private readonly api = inject(HouseholdApi);
  private readonly session = inject(SessionService);

  private readonly membersState = signal<Member[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly displayName = computed(() => this.session.me()?.displayName ?? null);
  readonly role = computed(() => this.session.me()?.role ?? null);
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  private readonly otherMembers = computed(() =>
    this.membersState().filter((m) => m.id !== this.session.userId()),
  );
  /** The last admin cannot delete the profile while other members remain. */
  readonly deletionBlocked = computed(
    () =>
      this.session.isAdmin() &&
      this.otherMembers().length > 0 &&
      !this.otherMembers().some((member) => member.role === 'admin'),
  );
  /** Deleting the profile of the only member deletes the household. */
  readonly householdWillBeDeleted = computed(
    () => this.membersState().length > 0 && this.otherMembers().length === 0,
  );

  load(): Promise<boolean> {
    return this.run(async () => {
      if (this.session.hasHousehold()) {
        this.membersState.set(await this.api.listMembers());
      }
    });
  }

  /** @returns `true` if the profile was deleted. */
  deleteProfile(): Promise<boolean> {
    return this.run(() => this.api.deleteAccount());
  }

  private async run(action: () => Promise<void>): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
