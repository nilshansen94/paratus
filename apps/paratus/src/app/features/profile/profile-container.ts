import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthSession } from '../../core/auth-session';
import { notifyOnError } from '../../core/notification-service';
import { Profile } from './profile';
import { ProfileService } from './profile-service';

@Component({
  selector: 'app-profile-container',
  imports: [Profile],
  template: `<app-profile
    [displayName]="service.displayName()"
    [role]="service.role()"
    [deletionBlocked]="service.deletionBlocked()"
    [householdWillBeDeleted]="service.householdWillBeDeleted()"
    [loading]="service.loading()"
    (back)="back()"
    (signOut)="signOut()"
    (deleteProfile)="deleteProfile()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileContainer {
  protected readonly service = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected back(): void {
    void this.router.navigate(['/settings']);
  }

  protected async deleteProfile(): Promise<void> {
    if (await this.service.deleteProfile()) await this.signOut();
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    void this.router.navigate(['/login']);
  }
}
