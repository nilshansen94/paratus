import { z } from 'zod';
import { productSchema } from '../../domain/product';

/** `POST /api/v1/products`; manual creation (global by default). */
export const createProductRequestSchema = productSchema
  .pick({ barcode: true, name: true, unit: true, category: true })
  .extend({ scope: productSchema.shape.scope.default('global') });
export type CreateProductRequest = z.input<typeof createProductRequestSchema>;

/** `PATCH /api/v1/products/:id` (admin only); `null` clears barcode or category. */
export const updateProductRequestSchema = z
  .object({
    name: productSchema.shape.name,
    unit: productSchema.shape.unit,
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
