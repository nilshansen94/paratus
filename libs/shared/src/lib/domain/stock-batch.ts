import { z } from 'zod';
import { expiryDateSchema, expiryStatusSchema } from './expiry';
import { productSchema } from './product';
import { storageLocationSchema } from './storage-location';

export const quantitySchema = z.number().int().min(0);

export const stockBatchSchema = z.object({
  id: z.uuid(),
  productId: z.uuid(),
  locationId: z.uuid(),
  expiryDate: expiryDateSchema,
  quantity: quantitySchema,
});
export type StockBatch = z.infer<typeof stockBatchSchema>;

/** Batch with resolved product/location and a precomputed expiry status. */
export const stockBatchDetailSchema = stockBatchSchema.extend({
  product: productSchema,
  location: storageLocationSchema,
  expiryStatus: expiryStatusSchema,
  /** The household's category of the product; absent if it has none. */
  categoryId: z.uuid().optional(),
});
export type StockBatchDetail = z.infer<typeof stockBatchDetailSchema>;
