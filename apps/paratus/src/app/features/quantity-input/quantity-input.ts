import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IonButton, IonIcon, IonInput } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { add, remove } from 'ionicons/icons';
import { textOf } from '../ionic-events';

/** Whole-number input with a minus and a plus button of the same height next to it. */
@Component({
  selector: 'app-quantity-input',
  imports: [IonButton, IonIcon, IonInput, TranslatePipe],
  templateUrl: './quantity-input.html',
  styleUrl: './quantity-input.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuantityInput {
  /** Already translated label. */
  readonly label = input.required<string>();
  /** Raw text of the field so invalid input can be validated by the parent. */
  readonly value = input('');
  readonly min = input(1);
  readonly max = input<number | null>(null);
  readonly disabled = input(false);

  readonly valueChange = output<string>();

  protected readonly textOf = textOf;
  private readonly current = computed(() =>
    /^\d+$/.test(this.value().trim()) ? Number(this.value()) : null,
  );
  protected readonly canDecrease = computed(() => {
    const current = this.current();
    return current !== null && current > this.min();
  });
  protected readonly canIncrease = computed(() => {
    const current = this.current();
    const max = this.max();
    return max === null || current === null || current < max;
  });

  constructor() {
    addIcons({ add, remove });
  }

  protected step(delta: 1 | -1): void {
    const current = this.current() ?? (delta > 0 ? this.min() - 1 : this.min());
    const max = this.max();
    const next = Math.max(this.min(), current + delta);
    this.valueChange.emit(String(max === null ? next : Math.min(next, max)));
  }
}
