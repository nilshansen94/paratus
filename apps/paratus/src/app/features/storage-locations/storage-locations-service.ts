import { inject, Service, signal } from '@angular/core';
import { StockBatchDetail, StorageLocation } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { ProductApi } from '../../core/product-api';
import { StockApi } from '../../core/stock-api';
import { DeleteLocationValue } from './storage-locations';

@Service()
export class StorageLocationsService {
  private readonly stockApi = inject(StockApi);
  private readonly productApi = inject(ProductApi);

  private readonly locationsState = signal<StorageLocation[]>([]);
  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly locations = this.locationsState.asReadonly();
  /** All batches; needed to tell whether a location still holds stock. */
  readonly batches = this.batchesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  load(): Promise<void> {
    return this.run(async () => undefined);
  }

  add(name: string): Promise<void> {
    return this.run(async () => {
      await this.productApi.createLocation(name);
    });
  }

  /** Stock of the deleted location is moved to the target location by the backend. */
  delete(value: DeleteLocationValue): Promise<void> {
    return this.run(async () => {
      await this.productApi.deleteLocation(
        value.locationId,
        value.targetLocationId ?? undefined,
      );
    });
  }

  /** Runs the change, then reloads locations and stock. */
  private async run(change: () => Promise<void>): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await change();
      const [locations, batches] = await Promise.all([
        this.stockApi.listLocations(),
        this.stockApi.listBatches(),
      ]);
      this.locationsState.set(locations);
      this.batchesState.set(batches);
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }
}
