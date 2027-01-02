import { computed, inject, Service, signal } from '@angular/core';
import { ExpiryDate, Member, Role } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { HouseholdApi } from '../../core/household-api';
import { inviteLinkOf } from '../../core/invite-link';
import { SessionService } from '../../core/session-service';

@Service()
export class MembersService {
  private readonly api = inject(HouseholdApi);
  private readonly session = inject(SessionService);

  private readonly membersState = signal<Member[]>([]);
  private readonly inviteValidUntilState = signal<ExpiryDate | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly members = this.membersState.asReadonly();
  readonly currentUserId = this.session.userId;
  readonly inviteValidUntil = this.inviteValidUntilState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  private readonly otherMembers = computed(() =>
    this.membersState().filter((m) => m.id !== this.currentUserId()),
  );
  /** The last admin cannot leave while other members remain. */
  readonly leaveBlocked = computed(
    () =>
      this.session.isAdmin() &&
      this.otherMembers().length > 0 &&
      !this.otherMembers().some((member) => member.role === 'admin'),
  );
  /** Leaving as the only member deletes the household. */
  readonly householdWillBeDeleted = computed(
    () => this.membersState().length > 0 && this.otherMembers().length === 0,
  );

  load(): Promise<unknown> {
    return this.run(async () => {
      this.membersState.set(await this.api.listMembers());
    });
  }

  /** Reuses the valid invite or creates one, then copies its link to the clipboard. */
  copyInviteLink(): Promise<unknown> {
    return this.run(async () => {
      const invite = await this.api.createInvite();
      this.inviteValidUntilState.set(invite.validUntil);
      await navigator.clipboard.writeText(
        inviteLinkOf(location.origin, invite.token),
      );
    });
  }

  remove(userId: string): Promise<unknown> {
    return this.run(async () => {
      await this.api.removeMember(userId);
      this.membersState.set(await this.api.listMembers());
    });
  }

  changeRole(userId: string, role: Role): Promise<unknown> {
    return this.run(async () => {
      await this.api.changeRole(userId, role);
      this.membersState.set(await this.api.listMembers());
    });
  }

  /** @returns `true` if the user left the household. */
  async leave(): Promise<boolean> {
    const left = await this.run(async () => {
      await this.api.leave();
      this.session.setMe(await this.api.me());
    });
    return left;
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
