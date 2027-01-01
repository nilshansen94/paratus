import { inject, Service, signal } from '@angular/core';
import {ProductCategory, StockBatchDetail, StorageLocation} from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import {ProductCategoryApi} from '../../core/product-category-api';
import {CategoryAssigner} from '../category-picker/category-assigner';
import {CategoryChoice} from '../category-picker/category-picker';
import { StockApi } from '../../core/stock-api';

const LAST_LOCATION_KEY = 'paratus.lastStorageLocationId';

@Service()
export class StockOverviewService {
  private readonly api = inject(StockApi);
  private readonly categoryApi = inject(ProductCategoryApi);
  private readonly assigner = inject(CategoryAssigner);

  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly locationsState = signal<StorageLocation[]>([]);
  private readonly categoriesState = signal<ProductCategory[]>([]);
  private readonly selectedState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly batches = this.batchesState.asReadonly();
  readonly locations = this.locationsState.asReadonly();
  readonly categories = this.categoriesState.asReadonly();
  /** Selected storage location; falls back to the first one if the stored id is gone. */
  readonly selectedLocationId = this.selectedState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      const [batches, locations, categories] = await Promise.all([
        this.api.listBatches(),
        this.api.listLocations(),
        this.categoryApi.list(),
      ]);
      this.categoriesState.set(categories);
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

  /** Moves the products into the chosen category (or out of any category), then reloads. */
  async assignCategory(
    productIds: string[],
    choice: CategoryChoice,
  ): Promise<void> {
    this.errorState.set(null);
    try {
      await this.assigner.assign(productIds, choice, this.categoriesState());
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return;
    }
    await this.load();
  }

  selectLocation(locationId: string): void {
    this.selectedState.set(locationId);
    localStorage.setItem(LAST_LOCATION_KEY, locationId);
  }
}
