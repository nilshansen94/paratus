import {ChangeDetectionStrategy, Component, input, output,} from '@angular/core';
import {IonButton, IonContent, IonSpinner, IonText} from '@ionic/angular';
import {TranslatePipe} from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  imports: [IonButton, IonContent, IonSpinner, IonText, TranslatePipe],
  templateUrl: './login.html',
  styleUrl: './login.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  readonly loading = input(false);
  readonly detail = input<string | null>(null);
  readonly devLogin = input(false);
  readonly googleSignIn = output<void>();
  readonly devSignIn = output<void>();
}
