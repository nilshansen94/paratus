import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { Login } from './login';
import { LoginService } from './login-service';

@Component({
  selector: 'app-login-container',
  imports: [Login],
  template: `<app-login
    [loading]="service.loading()"
    (googleSignIn)="service.signIn()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginContainer {
  protected readonly service = inject(LoginService);
  constructor() {
    notifyOnError(this.service.error);
    // better-auth redirects back with `?error=` when Google sign-in fails.
    if (inject(ActivatedRoute).snapshot.queryParamMap.has('error')) {
      this.service.reportFailure();
    }
  }
}
