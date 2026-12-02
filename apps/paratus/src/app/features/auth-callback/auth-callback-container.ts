import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { AuthCallback } from './auth-callback';
import { AuthCallbackService } from './auth-callback-service';

@Component({
  selector: 'app-auth-callback-container',
  imports: [AuthCallback],
  template: `<app-auth-callback />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCallbackContainer {
  private readonly service = inject(AuthCallbackService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.complete();
  }

  private async complete(): Promise<void> {
    const signedIn = await this.service.complete();
    // The guards route to the household setup or the stock overview.
    void this.router.navigate([signedIn ? '/' : '/login']);
  }
}
