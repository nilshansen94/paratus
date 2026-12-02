import { z } from 'zod';
import { unitSchema } from './unit';

export const productScopeSchema = z.enum(['global', 'household']);
export type ProductScope = z.infer<typeof productScopeSchema>;

export const productSourceSchema = z.enum(['open-food-facts', 'manual']);
export type ProductSource = z.infer<typeof productSourceSchema>;

export const NUTRI_SCORES = ['a', 'b', 'c', 'd', 'e'] as const;
export const nutriScoreSchema = z.enum(NUTRI_SCORES);
export type NutriScore = z.infer<typeof nutriScoreSchema>;

export const productSchema = z.object({
  id: z.uuid(),
  barcode: z.string().min(1).optional(),
  name: z.string().trim().min(1),
  unit: unitSchema,
  category: z.string().trim().min(1).optional(),
  // Optional details cached from Open Food Facts.
  brand: z.string().trim().min(1).optional(),
  quantityText: z.string().trim().min(1).optional(),
  ingredients: z.string().trim().min(1).optional(),
  nutriScore: nutriScoreSchema.optional(),
  allergens: z.array(z.string().trim().min(1)).optional(),
  scope: productScopeSchema,
  source: productSourceSchema,
});
export type Product = z.infer<typeof productSchema>;
