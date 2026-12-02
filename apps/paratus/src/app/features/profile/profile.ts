import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { Role } from '@paratus/shared';

@Component({
  selector: 'app-profile',
  imports: [
    IonButton,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Profile {
  readonly displayName = input<string | null>(null);
  readonly email = input<string | null>(null);
  readonly role = input<Role | null>(null);
  /** True for the last admin while other members remain. */
  readonly deletionBlocked = input(false);
  /** True if deleting the profile also deletes the household. */
  readonly householdWillBeDeleted = input(false);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly signOut = output<void>();
  readonly deleteProfile = output<void>();

  protected readonly confirming = signal(false);

  protected confirmDelete(): void {
    this.confirming.set(false);
    this.deleteProfile.emit();
  }
}
