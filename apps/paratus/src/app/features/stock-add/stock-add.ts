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
  IonDatetime,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  ExpiryDate,
  expiryDateSchema,
  Product,
  StorageLocation,
} from '@paratus/shared';
import { dateOf, selectedOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';
import { QuantityInput } from '../quantity-input/quantity-input';

export interface StockAddValue {
  locationId: string;
  expiryDate: ExpiryDate;
  quantity: number;
}

@Component({
  selector: 'app-stock-add',
  imports: [
    IonButton,
    IonContent,
    IonDatetime,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    PageHeader,
    QuantityInput,
    TranslatePipe,
  ],
  templateUrl: './stock-add.html',
  styleUrl: './stock-add.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockAdd {
  readonly product = input<Product | null>(null);
  readonly locations = input<StorageLocation[]>([]);
  /** Last-used location of this device, preselected if still available. */
  readonly defaultLocationId = input<string | null>(null);
  readonly loading = input(false);
  /** BCP 47 locale of the calendar; the device locale if unset. */
  readonly locale = input<string | undefined>(undefined);

  readonly save = output<StockAddValue>();
  readonly cancelled = output<void>();

  protected readonly dateOf = dateOf;
  protected readonly selectedOf = selectedOf;
  protected readonly locationId = linkedSignal<string | null>(() => {
    const preferred = this.defaultLocationId();
    return this.locations().some((location) => location.id === preferred)
      ? preferred
      : null;
  });
  protected readonly expiryDate = signal('');
  protected readonly quantity = signal('1');
  protected readonly submitted = signal(false);

  protected readonly expiryValid = computed(
    () => expiryDateSchema.safeParse(this.expiryDate()).success,
  );
  protected readonly quantityValid = computed(() => {
    const quantity = Number(this.quantity());
    return /^\d+$/.test(this.quantity().trim()) && quantity >= 1;
  });

  protected submit(): void {
    this.submitted.set(true);
    const locationId = this.locationId();
    if (
      this.loading() ||
      this.product() === null ||
      locationId === null ||
      !this.expiryValid() ||
      !this.quantityValid()
    ) {
      return;
    }
    this.save.emit({
      locationId,
      expiryDate: this.expiryDate(),
      quantity: Number(this.quantity()),
    });
  }
}
