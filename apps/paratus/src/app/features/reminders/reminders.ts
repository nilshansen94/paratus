import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { MAX_REMINDER_LEAD_TIMES } from '@paratus/shared';
import { textOf } from '../ionic-events';

@Component({
  selector: 'app-reminders',
  imports: [
    IonButton,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './reminders.html',
  styleUrl: './reminders.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Reminders {
  /** Saved lead times in days before expiry. */
  readonly leadTimesDays = input<number[]>([]);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly save = output<number[]>();

  protected readonly textOf = textOf;
  protected readonly maxLeadTimes = MAX_REMINDER_LEAD_TIMES;
  protected readonly days = linkedSignal(() =>
    [...this.leadTimesDays()].sort((a, b) => b - a),
  );
  protected readonly newDays = signal('');

  protected readonly limitReached = computed(
    () => this.days().length >= MAX_REMINDER_LEAD_TIMES,
  );
  protected readonly newDaysValid = computed(() => {
    const raw = this.newDays().trim();
    return (
      /^\d+$/.test(raw) &&
      Number(raw) >= 1 &&
      !this.days().includes(Number(raw))
    );
  });
  protected readonly canAdd = computed(
    () => this.newDaysValid() && !this.limitReached(),
  );

  protected add(): void {
    if (!this.canAdd()) {
      return;
    }
    this.days.update((days) =>
      [...days, Number(this.newDays())].sort((a, b) => b - a),
    );
    this.newDays.set('');
  }

  protected remove(value: number): void {
    this.days.update((days) => days.filter((day) => day !== value));
  }
}
