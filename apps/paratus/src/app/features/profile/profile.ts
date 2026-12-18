import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '@paratus/shared';
import { PageHeader } from '../page-header/page-header';
import { addIcons } from 'ionicons';
import { trash } from 'ionicons/icons';

@Component({
  selector: 'app-profile',
  imports: [
    IonButton,
    IonContent,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  constructor() {
    addIcons({ trash });
  }

  readonly displayName = input<string | null>(null);
  readonly email = input<string | null>(null);
  readonly role = input<Role | null>(null);
  /** True for the last admin while other members remain. */
  readonly deletionBlocked = input(false);
  /** True if deleting the profile also deletes the household. */
  readonly householdWillBeDeleted = input(false);
  readonly loading = input(false);

  readonly signOut = output<void>();
  readonly back = output<void>();
  readonly deleteProfile = output<void>();

  protected readonly confirming = signal(false);

  protected confirmDelete(): void {
    this.confirming.set(false);
    this.deleteProfile.emit();
  }
}
