import { EntityManager } from 'typeorm';
import { StockBatchEntity } from './stock-batch.entity';

/**
 * Moves a (row-locked) batch to another location. If the target already holds a batch with the
 * same product and expiry date, the quantities are merged. Call inside a transaction.
 * @returns the resulting batch.
 */
export async function moveBatch(
  manager: EntityManager,
  batch: StockBatchEntity,
  targetLocationId: string,
): Promise<StockBatchEntity> {
  if (batch.locationId === targetLocationId) return batch;
  const existing = await manager.findOne(StockBatchEntity, {
    where: {
      householdId: batch.householdId,
      productId: batch.productId,
      locationId: targetLocationId,
      expiryDate: batch.expiryDate,
    },
    lock: { mode: 'pessimistic_write' },
  });
  if (!existing) {
    batch.locationId = targetLocationId;
    return manager.save(StockBatchEntity, batch);
  }
  existing.quantity += batch.quantity;
  await manager.delete(StockBatchEntity, { id: batch.id });
  return manager.save(StockBatchEntity, existing);
}
