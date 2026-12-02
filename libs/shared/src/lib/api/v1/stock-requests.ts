import { z } from 'zod';
import { expiryDateSchema } from '../../domain/expiry';
import { quantitySchema } from '../../domain/stock-batch';

/** `POST /api/v1/stock-batches`; merges into an existing batch with the same product, location and expiry date. */
export const createStockBatchRequestSchema = z.object({
  productId: z.uuid(),
  locationId: z.uuid(),
  expiryDate: expiryDateSchema,
  quantity: quantitySchema.min(1),
});
export type CreateStockBatchRequest = z.infer<
  typeof createStockBatchRequestSchema
>;

/** `PATCH /api/v1/stock-batches/:id`; sets the quantity and/or moves the batch to another location. */
export const updateStockBatchRequestSchema = z
  .object({
    quantity: quantitySchema.optional(),
    locationId: z.uuid().optional(),
  })
  .refine(
    (value) => value.quantity !== undefined || value.locationId !== undefined,
    'Either quantity or locationId is required',
  );
export type UpdateStockBatchRequest = z.infer<
  typeof updateStockBatchRequestSchema
>;
