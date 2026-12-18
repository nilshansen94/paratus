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
import { localToday } from '../../core/local-today';
import { dateOf, selectedOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';
import { QuantityInput } from '../quantity-input/quantity-input';

const MAX_YEARS_AHEAD = 20;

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
  readonly createLocation = output<void>();

  /** Ionic otherwise limits the calendar to the end of the current year. */
  protected readonly maxDate = `${new Date().getFullYear() + MAX_YEARS_AHEAD}-12-31`;
  /** Stock cannot expire in the past. */
  protected readonly minDate = localToday();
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
    () =>
      expiryDateSchema.safeParse(this.expiryDate()).success &&
      this.expiryDate() >= this.minDate,
  );
  protected readonly canSubmit = computed(
    () =>
      !this.loading() &&
      this.product() !== null &&
      this.locationId() !== null &&
      this.expiryValid(),
  );
  protected readonly quantityValid = computed(() => {
    const quantity = Number(this.quantity());
    return /^\d+$/.test(this.quantity().trim()) && quantity >= 1;
  });

  protected submit(): void {
    this.submitted.set(true);
    const locationId = this.locationId();
    if (locationId === null || !this.canSubmit() || !this.quantityValid()) {
      return;
    }
    this.save.emit({
      locationId,
      expiryDate: this.expiryDate(),
      quantity: Number(this.quantity()),
    });
  }
}
