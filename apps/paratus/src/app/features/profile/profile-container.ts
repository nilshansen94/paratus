import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthSession } from '../../core/auth-session';
import { Profile } from './profile';
import { ProfileService } from './profile-service';

@Component({
  selector: 'app-profile-container',
  imports: [Profile],
  template: `<app-profile
    [displayName]="service.displayName()"
    [role]="service.role()"
    (back)="back()"
    (signOut)="signOut()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileContainer {
  protected readonly service = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthSession);

  protected back(): void {
    void this.router.navigate(['/settings']);
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    void this.router.navigate(['/login']);
  }
}
