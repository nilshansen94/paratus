import { z } from 'zod';

export const storageLocationSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1),
});
export type StorageLocation = z.infer<typeof storageLocationSchema>;
