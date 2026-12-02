import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { Login } from './login';
import { LoginService } from './login-service';

@Component({
  selector: 'app-login-container',
  imports: [Login],
  template: `<app-login
    [loading]="service.loading()"
    (googleSignIn)="signIn()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginContainer {
  protected readonly service = inject(LoginService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
  }

  protected async signIn(): Promise<void> {
    if (await this.service.signIn()) {
      // The guards route to the household setup or the stock overview.
      void this.router.navigate(['/']);
    }
  }
}
