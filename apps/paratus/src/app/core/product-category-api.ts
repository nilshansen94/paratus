import {HttpClient} from '@angular/common/http';
import {inject, Service} from '@angular/core';
import {
  AssignProductCategoryRequest,
  ProductCategory,
  productCategorySchema,
} from '@paratus/shared';
import {firstValueFrom} from 'rxjs';
import {z} from 'zod';
import {API} from './api';

/** Typed client for the household's product categories. */
@Service()
export class ProductCategoryApi {
  private readonly http = inject(HttpClient);

  async list(): Promise<ProductCategory[]> {
    const body = await firstValueFrom(
      this.http.get<unknown>(`${API}/product-categories`),
    );
    return z.array(productCategorySchema).parse(body);
  }

  async create(name: string): Promise<ProductCategory> {
    return productCategorySchema.parse(
      await firstValueFrom(
        this.http.post<unknown>(`${API}/product-categories`, {name}),
      ),
    );
  }

  async rename(id: string, name: string): Promise<ProductCategory> {
    return productCategorySchema.parse(
      await firstValueFrom(
        this.http.patch<unknown>(`${API}/product-categories/${id}`, {name}),
      ),
    );
  }

  async delete(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/product-categories/${id}`));
  }

  /** `categoryId: null` removes the products from their category. */
  async assign(request: AssignProductCategoryRequest): Promise<void> {
    await firstValueFrom(
      this.http.put(`${API}/product-categories/assignments`, request),
    );
  }
}
