import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IonButton, IonInput, IonSpinner, IonText } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { textOf } from '../ionic-events';

@Component({
  selector: 'app-household-setup',
  imports: [IonButton, IonInput, IonSpinner, IonText, TranslatePipe],
  templateUrl: './household-setup.html',
  styleUrl: './household-setup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HouseholdSetup {
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);
  readonly createHousehold = output<string>();
  readonly joinHousehold = output<string>();

  protected readonly textOf = textOf;
  protected readonly householdName = signal('');
  protected readonly inviteLink = signal('');
  protected readonly canCreate = computed(
    () => this.householdName().trim().length > 0 && !this.loading(),
  );
  protected readonly canJoin = computed(
    () => this.inviteLink().trim().length > 0 && !this.loading(),
  );

  protected create(): void {
    if (this.canCreate()) {
      this.createHousehold.emit(this.householdName().trim());
    }
  }

  protected join(): void {
    if (this.canJoin()) {
      this.joinHousehold.emit(this.inviteLink().trim());
    }
  }
}
