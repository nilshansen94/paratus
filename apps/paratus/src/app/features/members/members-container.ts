import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { Members } from './members';
import { MembersService } from './members-service';

@Component({
  selector: 'app-members-container',
  imports: [Members],
  template: `<app-members
    [members]="service.members()"
    [currentUserId]="service.currentUserId()"
    [inviteValidUntil]="service.inviteValidUntil()"
    [leaveBlocked]="service.leaveBlocked()"
    [householdWillBeDeleted]="service.householdWillBeDeleted()"
    [loading]="service.loading()"
    (copyInviteLink)="service.copyInviteLink()"
    (removeMember)="service.remove($event)"
    (changeRole)="service.changeRole($event.id, $event.role)"
    (leaveHousehold)="leave()"
    (back)="back()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembersContainer {
  protected readonly service = inject(MembersService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected async leave(): Promise<void> {
    if (await this.service.leave()) {
      // The household guard routes to the household setup.
      await this.router.navigate(['/']);
    }
  }

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
