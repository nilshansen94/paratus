import {z} from 'zod';
import {productCategorySchema} from '../../domain/product-category';

/** `POST /api/v1/product-categories` and `PATCH /api/v1/product-categories/:id`. */
export const productCategoryRequestSchema = productCategorySchema.pick({
  name: true,
});
export type ProductCategoryRequest = z.infer<
  typeof productCategoryRequestSchema
>;

export const MAX_ASSIGNED_PRODUCTS = 200;

/** `PUT /api/v1/product-categories/assignments`; `categoryId: null` removes the products from their category. */
export const assignProductCategoryRequestSchema = z.object({
  productIds: z.array(z.uuid()).min(1).max(MAX_ASSIGNED_PRODUCTS),
  categoryId: z.uuid().nullable(),
});
export type AssignProductCategoryRequest = z.infer<
  typeof assignProductCategoryRequestSchema
>;
