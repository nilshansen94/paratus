import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { StockBatchDetail, StorageLocation } from '@paratus/shared';
import { selectedOf, textOf } from '../ionic-events';

export interface DeleteLocationValue {
  locationId: string;
  /** Required if the location still holds stock. */
  targetLocationId: string | null;
}

export interface MoveBatchValue {
  batchId: string;
  locationId: string;
}

@Component({
  selector: 'app-storage-locations',
  imports: [
    IonButton,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './storage-locations.html',
  styleUrl: './storage-locations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorageLocations {
  readonly locations = input<StorageLocation[]>([]);
  readonly batches = input<StockBatchDetail[]>([]);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly addLocation = output<string>();
  readonly deleteLocation = output<DeleteLocationValue>();
  readonly moveBatch = output<MoveBatchValue>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly newName = signal('');
  protected readonly deletingId = signal<string | null>(null);
  protected readonly targetId = signal<string | null>(null);

  protected readonly canAdd = computed(
    () => this.newName().trim().length > 0 && !this.loading(),
  );
  protected readonly deleting = computed(
    () =>
      this.locations().find((location) => location.id === this.deletingId()) ??
      null,
  );
  protected readonly deletingHasStock = computed(() =>
    this.batches().some((batch) => batch.locationId === this.deletingId()),
  );
  protected readonly targets = computed(() =>
    this.locations().filter((location) => location.id !== this.deletingId()),
  );
  protected readonly canConfirmDelete = computed(
    () =>
      this.deleting() !== null &&
      !this.loading() &&
      (!this.deletingHasStock() || this.targetId() !== null),
  );

  protected add(): void {
    if (this.canAdd()) {
      this.addLocation.emit(this.newName().trim());
      this.newName.set('');
    }
  }

  protected startDelete(locationId: string): void {
    this.deletingId.set(locationId);
    this.targetId.set(null);
  }

  protected cancelDelete(): void {
    this.deletingId.set(null);
    this.targetId.set(null);
  }

  protected confirmDelete(): void {
    const locationId = this.deletingId();
    if (locationId === null || !this.canConfirmDelete()) {
      return;
    }
    this.deleteLocation.emit({
      locationId,
      targetLocationId: this.deletingHasStock() ? this.targetId() : null,
    });
    this.cancelDelete();
  }

  protected move(batch: StockBatchDetail, locationId: string): void {
    if (locationId !== '' && locationId !== batch.locationId) {
      this.moveBatch.emit({ batchId: batch.id, locationId });
    }
  }
}
