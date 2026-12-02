import { z } from 'zod';
import { unitSchema } from './unit';

export const productScopeSchema = z.enum(['global', 'household']);
export type ProductScope = z.infer<typeof productScopeSchema>;

export const productSourceSchema = z.enum(['open-food-facts', 'manual']);
export type ProductSource = z.infer<typeof productSourceSchema>;

export const productSchema = z.object({
  id: z.uuid(),
  barcode: z.string().min(1).optional(),
  name: z.string().trim().min(1),
  unit: unitSchema,
  category: z.string().trim().min(1).optional(),
  scope: productScopeSchema,
  source: productSourceSchema,
});
export type Product = z.infer<typeof productSchema>;
