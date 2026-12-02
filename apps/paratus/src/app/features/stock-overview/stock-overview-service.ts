import { inject, Service, signal } from '@angular/core';
import { StockBatchDetail } from '@paratus/shared';
import { errorKeyOf, StockApi } from '../../core/api';
import { StockApi } from '../../core/stock-api';

@Service()
export class StockOverviewService {
  private readonly api = inject(StockApi);

  private readonly batchesState = signal<StockBatchDetail[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly batches = this.batchesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      this.batchesState.set(await this.api.listBatches());
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }
}
