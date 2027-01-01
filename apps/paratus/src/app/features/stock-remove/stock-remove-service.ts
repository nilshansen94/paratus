import { inject, Service, signal } from '@angular/core';
import { hasOtherStock, Product, StockBatchDetail } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { StockApi } from '../../core/stock-api';
import { StockRemoveValue } from './stock-remove';

@Service()
export class StockRemoveService {
  private readonly api = inject(StockApi);
  private productId: string | null = null;

  private readonly productState = signal<Product | null>(null);
  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly zeroBatchState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly product = this.productState.asReadonly();
  readonly batches = this.batchesState.asReadonly();
  /** Batch that just reached 0 and awaits a delete/keep decision. */
  readonly zeroBatchId = this.zeroBatchState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(productId: string): Promise<void> {
    this.productId = productId;
    this.productState.set(null);
    this.zeroBatchState.set(null);
    await this.run(async () => {
      const [product, batches] = await Promise.all([
        this.api.getProduct(productId),
        this.api.listBatches(productId),
      ]);
      this.productState.set(product);
      this.batchesState.set(batches);
    });
  }

  /** @returns `true` if the removal is complete, `false` on error or while a delete/keep decision is pending. */
  async remove(value: StockRemoveValue): Promise<boolean> {
    const batch = this.batchesState().find(
      (entry) => entry.id === value.batchId,
    );
    if (!batch) {
      return false;
    }
    const quantity = batch.quantity - value.quantity;
    await this.mutate(() => this.api.updateBatch(batch.id, { quantity }));
    if (this.errorState() === null && quantity === 0) {
      if (hasOtherStock(this.batchesState(), batch.id)) {
        await this.deleteBatch(batch.id);
      } else {
        this.zeroBatchState.set(batch.id);
        return false;
      }
    }
    return this.errorState() === null;
  }

  /** @returns `true` if the product has no stock left afterwards. */
  async deleteBatch(batchId: string): Promise<boolean> {
    this.zeroBatchState.set(null);
    await this.mutate(() => this.api.deleteBatch(batchId));
    return this.errorState() === null && this.batchesState().length === 0;
  }

  keepBatch(): void {
    this.zeroBatchState.set(null);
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
