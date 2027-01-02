import { z } from 'zod';
import { amountSchema, barcodeSchema, OFF_MAX_LENGTH, productSchema } from '../../domain/product';

/** `POST /api/v1/products`; manual creation. Manual products are always household-private. */
export const createProductRequestSchema = productSchema
  .pick({
    barcode: true,
    name: true,
    unit: true,
    amount: true,
    category: true,
  })
  .refine((value) => value.unit === 'pack' || value.amount !== undefined, {
    path: ['amount'],
    message: 'Amount is required unless the unit is pack',
  });
export type CreateProductRequest = z.input<typeof createProductRequestSchema>;

/** `PATCH /api/v1/products/:id` (admin only); `null` clears barcode, amount or category. */
export const updateProductRequestSchema = z
  .object({
    name: productSchema.shape.name,
    unit: productSchema.shape.unit,
    amount: amountSchema.nullable(),
    barcode: z.string().min(1).nullable(),
    category: z.string().trim().min(1).nullable(),
  })
  .partial()
  .refine((value) => Object.keys(value).length > 0, 'No field to update');
export type UpdateProductRequest = z.infer<typeof updateProductRequestSchema>;

/** `GET /api/v1/products?search=&barcode=` */
export const listProductsQuerySchema = z.object({
  search: z.string().trim().min(1).optional(),
  barcode: z.string().min(1).optional(),
});
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;

/** `GET /api/v1/products/lookup?barcode=`; database only, 404 if unknown. */
export const lookupProductQuerySchema = z.object({ barcode: barcodeSchema });
export type LookupProductQuery = z.infer<typeof lookupProductQuerySchema>;

/**
 * `POST /api/v1/products/off`; the client sends the Open Food Facts data it
 * fetched after a scan. Stored as a global catalogue product unless the
 * barcode is already known.
 */
export const registerOffProductRequestSchema = z.object({
  barcode: barcodeSchema,
  name: productSchema.shape.name.max(OFF_MAX_LENGTH.name),
  unit: productSchema.shape.unit,
  amount: productSchema.shape.amount,
  category: productSchema.shape.category
    .unwrap()
    .max(OFF_MAX_LENGTH.short)
    .optional(),
  brand: productSchema.shape.brand
    .unwrap()
    .max(OFF_MAX_LENGTH.short)
    .optional(),
  quantityText: productSchema.shape.quantityText
    .unwrap()
    .max(OFF_MAX_LENGTH.short)
    .optional(),
  ingredients: productSchema.shape.ingredients
    .unwrap()
    .max(OFF_MAX_LENGTH.ingredients)
    .optional(),
  nutriScore: productSchema.shape.nutriScore,
  allergens: z
    .array(z.string().trim().min(1).max(OFF_MAX_LENGTH.short))
    .max(OFF_MAX_LENGTH.allergens)
    .optional(),
  imageUrl: productSchema.shape.imageUrl
    .unwrap()
    .max(OFF_MAX_LENGTH.imageUrl)
    .optional(),
});
export type RegisterOffProductRequest = z.input<
  typeof registerOffProductRequestSchema
>;
