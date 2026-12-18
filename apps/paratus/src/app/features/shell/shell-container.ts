import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  IonIcon,
  IonLabel,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { basket, settings } from 'ionicons/icons';

/** Layout for all screens behind login and household setup: routed pages above a bottom tab bar. */
@Component({
  selector: 'app-shell-container',
  imports: [IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs, TranslatePipe],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="stock">
          <ion-icon name="basket" />
          <ion-label>{{ 'nav.stock' | translate }}</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="settings">
          <ion-icon name="settings" />
          <ion-label>{{ 'nav.settings' | translate }}</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellContainer {
  constructor() {
    addIcons({ basket, settings });
  }
}
