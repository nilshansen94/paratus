import {ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal,} from '@angular/core';
import {IonButton, IonContent, IonFab, IonFabButton, IonIcon, IonItem, IonLabel, IonList, IonNote, IonSpinner,} from '@ionic/angular';
import {addIcons} from 'ionicons';
import {add, trash} from 'ionicons/icons';
import {TranslatePipe} from '@ngx-translate/core';
import {MAX_REMINDER_LEAD_TIMES} from '@paratus/shared';
import {PageHeader} from '../page-header/page-header';
import {QuantityInput} from '../quantity-input/quantity-input';

@Component({
  selector: 'app-reminders',
  imports: [
    IonButton,
    IonContent,
    IonFab,
    IonFabButton,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    PageHeader,
    QuantityInput,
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
  /** Notifications are blocked in the system settings. */
  readonly permissionDenied = input(false);

  readonly save = output<number[]>();
  readonly back = output<void>();

  constructor() {
    addIcons({add, trash});
  }

  protected readonly maxLeadTimes = MAX_REMINDER_LEAD_TIMES;
  protected readonly days = linkedSignal(() =>
    [...this.leadTimesDays()].sort((a, b) => a - b),
  );
  protected readonly adding = signal(false);
  protected readonly newDays = signal('');

  protected readonly limitReached = computed(
    () => this.days().length >= MAX_REMINDER_LEAD_TIMES,
  );
  protected readonly newDaysValid = computed(() => {
    const raw = this.newDays().trim();
    return /^\d+$/.test(raw) && !this.days().includes(Number(raw));
  });
  protected readonly canAdd = computed(
    () => this.newDaysValid() && !this.limitReached(),
  );

  protected add(): void {
    if (!this.canAdd()) {
      return;
    }
    this.days.update((days) =>
      [...days, Number(this.newDays())].sort((a, b) => a - b),
    );
    this.cancelAdd();
    this.save.emit(this.days());
  }

  protected cancelAdd(): void {
    this.newDays.set('');
    this.adding.set(false);
  }

  protected remove(value: number): void {
    this.days.update((days) => days.filter((day) => day !== value));
    this.save.emit(this.days());
  }
}
