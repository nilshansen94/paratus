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
  IonFooter,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonPopover,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  hasOtherStock,
  Product,
  StockBatchDetail,
  StorageLocation,
} from '@paratus/shared';
import { addIcons } from 'ionicons';
import { add, remove, trash } from 'ionicons/icons';
import { selectedOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';

export interface ChangeQuantityValue {
  batchId: string;
  quantity: number;
}

export interface MoveBatchValue {
  batchId: string;
  locationId: string;
}

@Component({
  selector: 'app-product-detail',
  imports: [
    IonButton,
    IonContent,
    IonFooter,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonPopover,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetail {
  readonly product = input<Product | null>(null);
  /** Batches of this product only. */
  readonly batches = input<StockBatchDetail[]>([]);
  readonly locations = input<StorageLocation[]>([]);
  readonly loading = input(false);
  /** Only admins may correct product data. */
  readonly isAdmin = input(false);

  readonly back = output<void>();
  readonly addStock = output<void>();
  readonly editProduct = output<void>();
  readonly changeQuantity = output<ChangeQuantityValue>();
  readonly deleteBatch = output<string>();
  readonly moveBatch = output<MoveBatchValue>();

  protected readonly selectedOf = selectedOf;
  /** Batch whose last unit is about to be removed and awaits a delete/keep decision. */
  protected readonly zeroBatchId = signal<string | null>(null);

  protected readonly imageFailed = linkedSignal(() => {
    this.product();
    return false;
  });
  protected readonly sortedBatches = computed(() =>
    [...this.batches()].sort((a, b) =>
      a.expiryDate.localeCompare(b.expiryDate),
    ),
  );
  protected readonly zeroBatch = computed(
    () =>
      this.batches().find((batch) => batch.id === this.zeroBatchId()) ?? null,
  );
  protected readonly facts = computed(() => {
    const product = this.product();
    if (product === null) {
      return [];
    }
    return [
      { key: 'brand', value: product.brand },
      { key: 'quantityText', value: product.quantityText },
      {
        key: 'nutriScore',
        value: product.nutriScore?.toUpperCase(),
      },
      { key: 'allergens', value: product.allergens?.join(', ') },
      { key: 'ingredients', value: product.ingredients },
    ].filter((fact): fact is { key: string; value: string } => !!fact.value);
  });

  constructor() {
    addIcons({ add, remove, trash });
  }

  protected increase(batch: StockBatchDetail): void {
    this.changeQuantity.emit({
      batchId: batch.id,
      quantity: batch.quantity + 1,
    });
  }

  protected decrease(batch: StockBatchDetail): void {
    if (batch.quantity > 1) {
      this.changeQuantity.emit({
        batchId: batch.id,
        quantity: batch.quantity - 1,
      });
    } else if (batch.quantity === 1) {
      if (hasOtherStock(this.batches(), batch.id)) {
        this.deleteBatch.emit(batch.id);
      } else {
        this.zeroBatchId.set(batch.id);
      }
    }
  }

  protected keep(batch: StockBatchDetail): void {
    this.zeroBatchId.set(null);
    this.changeQuantity.emit({ batchId: batch.id, quantity: 0 });
  }

  protected delete(batch: StockBatchDetail): void {
    this.zeroBatchId.set(null);
    this.deleteBatch.emit(batch.id);
  }

  protected move(batch: StockBatchDetail, locationId: string): void {
    if (locationId !== '' && locationId !== batch.locationId) {
      this.moveBatch.emit({ batchId: batch.id, locationId });
    }
  }
}
