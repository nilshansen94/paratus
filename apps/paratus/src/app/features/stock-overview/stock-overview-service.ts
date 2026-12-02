import { inject, Service, signal } from '@angular/core';
import { StockBatchDetail, StorageLocation } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { StockApi } from '../../core/stock-api';

const LAST_LOCATION_KEY = 'paratus.lastStorageLocationId';

@Service()
export class StockOverviewService {
  private readonly api = inject(StockApi);

  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly locationsState = signal<StorageLocation[]>([]);
  private readonly selectedState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly batches = this.batchesState.asReadonly();
  readonly locations = this.locationsState.asReadonly();
  /** Selected storage location; falls back to the first one if the stored id is gone. */
  readonly selectedLocationId = this.selectedState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      const [batches, locations] = await Promise.all([
        this.api.listBatches(),
        this.api.listLocations(),
      ]);
      this.batchesState.set(batches);
      this.locationsState.set(locations);
      const stored = localStorage.getItem(LAST_LOCATION_KEY);
      this.selectedState.set(
        locations.find((location) => location.id === stored)?.id ??
          locations[0]?.id ??
          null,
      );
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }

  selectLocation(locationId: string): void {
    this.selectedState.set(locationId);
    localStorage.setItem(LAST_LOCATION_KEY, locationId);
  }
}
