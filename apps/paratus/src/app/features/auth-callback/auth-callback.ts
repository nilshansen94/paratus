import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IonContent, IonSpinner } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'app-auth-callback',
  imports: [IonContent, IonSpinner, TranslatePipe],
  template: `<ion-content>
    <section class="ion-padding ion-text-center">
      <ion-spinner name="dots" />
      <p>{{ 'authCallback.signingIn' | translate }}</p>
    </section>
  </ion-content>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthCallback {}
