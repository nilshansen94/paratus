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
  IonContent,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { MAX_REMINDER_LEAD_TIMES } from '@paratus/shared';
import { textOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-reminders',
  imports: [
    IonButton,
    IonContent,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    PageHeader,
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

  readonly save = output<number[]>();
  readonly back = output<void>();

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
