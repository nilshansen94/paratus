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
  IonIcon,
  IonItem,
  IonList,
  IonNote,
  IonPopover,
  IonRadio,
  IonRadioGroup,
  IonSpinner,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { Product, StockBatchDetail } from '@paratus/shared';
import { addIcons } from 'ionicons';
import { trash } from 'ionicons/icons';
import { selectedOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';
import { QuantityInput } from '../quantity-input/quantity-input';

export interface StockRemoveValue {
  batchId: string;
  quantity: number;
}

@Component({
  selector: 'app-stock-remove',
  imports: [
    IonButton,
    IonPopover,
    IonContent,
    IonIcon,
    IonItem,
    IonList,
    IonNote,
    IonRadio,
    IonRadioGroup,
    IonSpinner,
    PageHeader,
    QuantityInput,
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

  readonly remove = output<StockRemoveValue>();
  readonly deleteBatch = output<string>();
  readonly keepBatch = output<string>();
  readonly cancelled = output<void>();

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

  constructor() {
    addIcons({ trash });
  }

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
