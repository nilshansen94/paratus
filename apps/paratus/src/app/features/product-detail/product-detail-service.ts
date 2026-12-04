import { inject, Service, signal } from '@angular/core';
import { Product, StockBatchDetail, StorageLocation } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { SessionService } from '../../core/session-service';
import { StockApi } from '../../core/stock-api';

@Service()
export class ProductDetailService {
  private readonly api = inject(StockApi);
  private readonly session = inject(SessionService);
  private productId: string | null = null;

  private readonly productState = signal<Product | null>(null);
  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly locationsState = signal<StorageLocation[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly product = this.productState.asReadonly();
  /** Batches of the current product only. */
  readonly batches = this.batchesState.asReadonly();
  readonly locations = this.locationsState.asReadonly();
  readonly isAdmin = this.session.isAdmin;
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(productId: string): Promise<void> {
    if (this.productId !== productId) {
      this.productState.set(null);
      this.batchesState.set([]);
    }
    this.productId = productId;
    await this.run(async () => {
      const [product, batches, locations] = await Promise.all([
        this.api.getProduct(productId),
        this.api.listBatches(productId),
        this.api.listLocations(),
      ]);
      this.productState.set(product);
      this.batchesState.set(batches);
      this.locationsState.set(locations);
    });
  }

  changeQuantity(batchId: string, quantity: number): Promise<void> {
    return this.mutate(() => this.api.updateBatch(batchId, { quantity }));
  }

  /** @returns `true` if the product has no stock left afterwards. */
  async deleteBatch(batchId: string): Promise<boolean> {
    await this.mutate(() => this.api.deleteBatch(batchId));
    return this.errorState() === null && this.batchesState().length === 0;
  }

  moveBatch(batchId: string, locationId: string): Promise<void> {
    return this.mutate(() => this.api.updateBatch(batchId, { locationId }));
  }

  private mutate(change: () => Promise<void>): Promise<void> {
    return this.run(async () => {
      await change();
      if (this.productId !== null) {
        this.batchesState.set(await this.api.listBatches(this.productId));
      }
    });
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }
}
