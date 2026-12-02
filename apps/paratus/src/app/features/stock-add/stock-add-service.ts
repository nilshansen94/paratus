import { inject, Service, signal } from '@angular/core';
import { Product, StorageLocation } from '@paratus/shared';
import { errorKeyOf, StockApi } from '../../core/api';
import { StockApi } from '../../core/stock-api';
import { StockAddValue } from './stock-add';

const LAST_LOCATION_KEY = 'paratus.lastStorageLocationId';

@Service()
export class StockAddService {
  private readonly api = inject(StockApi);

  private readonly productState = signal<Product | null>(null);
  private readonly locationsState = signal<StorageLocation[]>([]);
  private readonly defaultLocationState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly product = this.productState.asReadonly();
  readonly locations = this.locationsState.asReadonly();
  /** Last-used storage location of this device. */
  readonly defaultLocationId = this.defaultLocationState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(productId: string): Promise<void> {
    this.productState.set(null);
    this.defaultLocationState.set(localStorage.getItem(LAST_LOCATION_KEY));
    await this.run(async () => {
      const [product, locations] = await Promise.all([
        this.api.getProduct(productId),
        this.api.listLocations(),
      ]);
      this.productState.set(product);
      this.locationsState.set(locations);
    });
  }

  /** @returns `true` if the stock was added. */
  async add(productId: string, value: StockAddValue): Promise<boolean> {
    const succeeded = await this.run(() =>
      this.api.createBatch({ productId, ...value }),
    );
    if (succeeded) {
      localStorage.setItem(LAST_LOCATION_KEY, value.locationId);
    }
    return succeeded;
  }

  private async run(action: () => Promise<unknown>): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
