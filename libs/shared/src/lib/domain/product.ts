import { z } from 'zod';
import { unitSchema } from './unit';

export const productScopeSchema = z.enum(['global', 'household']);
export type ProductScope = z.infer<typeof productScopeSchema>;

export const productSourceSchema = z.enum([
  'open-food-facts',
  'manual',
  'override',
]);
export type ProductSource = z.infer<typeof productSourceSchema>;

export const NUTRI_SCORES = ['a', 'b', 'c', 'd', 'e'] as const;
export const nutriScoreSchema = z.enum(NUTRI_SCORES);
export type NutriScore = z.infer<typeof nutriScoreSchema>;

/** EAN-8, UPC-A, EAN-13 and GTIN-14 consist of 8 to 14 digits. */
export const barcodeSchema = z.string().regex(/^\d{8,14}$/);

/** Upper bounds for text taken from Open Food Facts. */
export const OFF_MAX_LENGTH = {
  name: 200,
  short: 200,
  ingredients: 5000,
  allergens: 30,
  imageUrl: 500,
} as const;

export const imageUrlSchema = z.url({ protocol: /^https$/ });

export const amountSchema = z.number().positive().max(1_000_000);

export const productSchema = z.object({
  id: z.uuid(),
  barcode: z.string().min(1).optional(),
  name: z.string().trim().min(1),
  unit: unitSchema,
  /** Content of one package in `unit`; not used for `pack`. */
  amount: amountSchema.optional(),
  category: z.string().trim().min(1).optional(),
  // Optional details cached from Open Food Facts.
  brand: z.string().trim().min(1).optional(),
  quantityText: z.string().trim().min(1).optional(),
  ingredients: z.string().trim().min(1).optional(),
  nutriScore: nutriScoreSchema.optional(),
  allergens: z.array(z.string().trim().min(1)).optional(),
  imageUrl: imageUrlSchema.optional(),
  scope: productScopeSchema,
  source: productSourceSchema,
});
export type Product = z.infer<typeof productSchema>;
