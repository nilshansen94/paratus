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
  IonList,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { Product, StockBatchDetail } from '@paratus/shared';
import { selectedOf, textOf } from '../ionic-events';

export interface StockRemoveValue {
  batchId: string;
  quantity: number;
}

@Component({
  selector: 'app-stock-remove',
  imports: [
    IonButton,
    IonInput,
    IonItem,
    IonList,
    IonNote,
    IonRadio,
    IonRadioGroup,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './stock-remove.html',
  styleUrl: './stock-remove.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockRemove {
  readonly product = input<Product | null>(null);
  /** All batches of the scanned product; the user must pick one explicitly. */
  readonly batches = input<StockBatchDetail[]>([]);
  /** Batch whose quantity just reached 0 and awaits a delete/keep decision. */
  readonly zeroBatchId = input<string | null>(null);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly remove = output<StockRemoveValue>();
  readonly deleteBatch = output<string>();
  readonly keepBatch = output<string>();
  readonly cancelled = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly selectedId = linkedSignal<
    StockBatchDetail[],
    string | null
  >({
    source: this.batches,
    computation: (batches, previous) =>
      batches.some((batch) => batch.id === previous?.value)
        ? (previous?.value ?? null)
        : null,
  });
  protected readonly amount = signal('1');
  protected readonly submitted = signal(false);

  protected readonly selectedBatch = computed(
    () =>
      this.batches().find((batch) => batch.id === this.selectedId()) ?? null,
  );
  protected readonly zeroBatch = computed(
    () =>
      this.batches().find((batch) => batch.id === this.zeroBatchId()) ?? null,
  );
  protected readonly amountValid = computed(() => {
    const batch = this.selectedBatch();
    const amount = Number(this.amount());
    return (
      batch !== null &&
      /^\d+$/.test(this.amount().trim()) &&
      amount >= 1 &&
      amount <= batch.quantity
    );
  });

  protected submit(): void {
    this.submitted.set(true);
    const batch = this.selectedBatch();
    if (this.loading() || batch === null || !this.amountValid()) {
      return;
    }
    this.remove.emit({ batchId: batch.id, quantity: Number(this.amount()) });
  }
}
