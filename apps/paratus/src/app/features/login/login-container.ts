import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Login } from './login';
import { LoginService } from './login-service';

@Component({
  selector: 'app-login-container',
  imports: [Login],
  template: `<app-login />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginContainer {
  protected readonly service = inject(LoginService);
}
