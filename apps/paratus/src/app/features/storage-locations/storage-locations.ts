import {ChangeDetectionStrategy, Component, computed, input, output, signal,} from '@angular/core';
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonPopover,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular';
import {TranslatePipe} from '@ngx-translate/core';
import {StockBatchDetail, StorageLocation} from '@paratus/shared';
import {selectedOf, textOf} from '../ionic-events';
import {PageHeader} from '../page-header/page-header';
import {addIcons} from 'ionicons';
import {add, trash} from 'ionicons/icons';

export interface DeleteLocationValue {
  locationId: string;
  /** Required if the location still holds stock. */
  targetLocationId: string | null;
}

@Component({
  selector: 'app-storage-locations',
  imports: [
    IonButton,
    IonPopover,
    IonContent,
    IonFab,
    IonFabButton,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './storage-locations.html',
  styleUrl: './storage-locations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StorageLocations {
  constructor() {
    addIcons({add, trash});
  }

  readonly locations = input<StorageLocation[]>([]);
  /** Needed to detect whether a location to delete still holds stock. */
  readonly batches = input<StockBatchDetail[]>([]);
  readonly loading = input(false);

  readonly addLocation = output<string>();
  readonly deleteLocation = output<DeleteLocationValue>();
  readonly back = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly adding = signal(false);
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
      this.cancelAdd();
    }
  }

  protected cancelAdd(): void {
    this.newName.set('');
    this.adding.set(false);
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
}
