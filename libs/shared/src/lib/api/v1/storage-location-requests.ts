import { z } from 'zod';

/** `POST /api/v1/storage-locations` and `PATCH /api/v1/storage-locations/:id` (admin only). */
export const storageLocationRequestSchema = z.object({
  name: z.string().trim().min(1).max(100),
});
export type StorageLocationRequest = z.infer<
  typeof storageLocationRequestSchema
>;

/** `DELETE /api/v1/storage-locations/:id?targetLocationId=`; required if the location holds stock. */
export const deleteStorageLocationQuerySchema = z.object({
  targetLocationId: z.uuid().optional(),
});
export type DeleteStorageLocationQuery = z.infer<
  typeof deleteStorageLocationQuerySchema
>;
