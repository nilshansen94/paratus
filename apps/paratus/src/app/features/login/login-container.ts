import {ChangeDetectionStrategy, Component, inject, isDevMode,} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {notifyOnError} from '../../core/notification-service';
import {Login} from './login';
import {LoginService} from './login-service';

@Component({
  selector: 'app-login-container',
  imports: [Login],
  template: `<app-login
    [loading]="service.loading()"
    [detail]="service.detail()"
    [devLogin]="devLogin"
    (googleSignIn)="googleSignIn()"
    (devSignIn)="devSignIn()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginContainer {
  protected readonly service = inject(LoginService);
  private readonly router = inject(Router);
  protected readonly devLogin = isDevMode();

  constructor() {
    notifyOnError(this.service.error);
    // better-auth redirects back with `?error=` when Google sign-in fails.
    const reason = inject(ActivatedRoute).snapshot.queryParamMap.get('error');
    if (reason !== null) {
      this.service.reportFailure(reason);
    }
  }

  protected async googleSignIn(): Promise<void> {
    if (await this.service.signIn()) {
      void this.router.navigate(['/']);
    }
  }

  protected async devSignIn(): Promise<void> {
    if (await this.service.devSignIn()) {
      void this.router.navigate(['/']);
    }
  }
}
