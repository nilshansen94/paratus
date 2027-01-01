import { ExpiryDate, ExpiryStatus } from './expiry';
import { Product } from './product';
import { StockBatchDetail } from './stock-batch';

export interface ProductStockSummary {
  product: Product;
  categoryId?: string;
  /** Sum of all batch quantities of the product. */
  totalQuantity: number;
  /** Worst status among batches that hold stock; `null` if none does. */
  status: ExpiryStatus | null;
  /** All statuses present among batches that hold stock. */
  statuses: ExpiryStatus[];
  /** Earliest expiry date among batches that hold stock. */
  nextExpiry: ExpiryDate | null;
}

const SEVERITY: Record<ExpiryStatus, number> = {
  expired: 0,
  'expiring-soon': 1,
  'long-lasting': 2,
};

/** Collapses batches into one entry per product. Batches at 0 are refill hints and do not affect status. */
export function summarizeStockByProduct(
  batches: readonly StockBatchDetail[],
): ProductStockSummary[] {
  const byProduct = new Map<string, ProductStockSummary>();
  for (const batch of batches) {
    const summary = byProduct.get(batch.product.id) ?? {
      product: batch.product,
      ...(batch.categoryId ? {categoryId: batch.categoryId} : {}),
      totalQuantity: 0,
      status: null,
      statuses: [],
      nextExpiry: null,
    };
    summary.totalQuantity += batch.quantity;
    if (batch.quantity > 0) {
      if (!summary.statuses.includes(batch.expiryStatus)) {
        summary.statuses.push(batch.expiryStatus);
      }
      if (
        summary.nextExpiry === null ||
        batch.expiryDate < summary.nextExpiry
      ) {
        summary.nextExpiry = batch.expiryDate;
      }
    }
    byProduct.set(batch.product.id, summary);
  }
  return [...byProduct.values()].map((summary) => ({
    ...summary,
    status:
      [...summary.statuses].sort((a, b) => SEVERITY[a] - SEVERITY[b])[0] ??
      null,
  }));
}

/** True if the product has another batch (e.g. other expiry date) that still holds stock. */
export function hasOtherStock(
  batches: readonly Pick<StockBatchDetail, 'id' | 'quantity'>[],
  batchId: string,
): boolean {
  return batches.some((batch) => batch.id !== batchId && batch.quantity > 0);
}
