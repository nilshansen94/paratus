import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import {
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import {alarm, cube, folder, language, people, person} from 'ionicons/icons';
import { PageHeader } from '../page-header/page-header';

export const SETTINGS_ENTRIES = [
  { id: 'members', icon: 'people' },
  { id: 'profile', icon: 'person' },
  { id: 'reminders', icon: 'alarm' },
  { id: 'storage-locations', icon: 'cube' },
  {id: 'categories', icon: 'folder'},
  { id: 'language', icon: 'language' },
] as const;
export type SettingsEntry = (typeof SETTINGS_ENTRIES)[number]['id'];

@Component({
  selector: 'app-settings',
  imports: [
    IonContent,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './settings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Settings {
  readonly entrySelected = output<SettingsEntry>();

  protected readonly entries = SETTINGS_ENTRIES;

  constructor() {
    addIcons({alarm, cube, folder, language, people, person});
  }
}
