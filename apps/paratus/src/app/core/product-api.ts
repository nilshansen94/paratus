import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import {
  CreateProductRequest,
  Product,
  StorageLocation,
  UpdateProductRequest,
  productSchema,
  storageLocationSchema,
} from '@paratus/shared';
import { firstValueFrom } from 'rxjs';
import { API } from './api';

/** Typed client for product and storage location management. */
@Service()
export class ProductApi {
  private readonly http = inject(HttpClient);

  async createProduct(request: CreateProductRequest): Promise<Product> {
    return productSchema.parse(
      await firstValueFrom(this.http.post<unknown>(`${API}/products`, request)),
    );
  }

  async updateProduct(
    id: string,
    request: UpdateProductRequest,
  ): Promise<Product> {
    return productSchema.parse(
      await firstValueFrom(
        this.http.patch<unknown>(`${API}/products/${id}`, request),
      ),
    );
  }

  async deleteProduct(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/products/${id}`));
  }

  async createLocation(name: string): Promise<StorageLocation> {
    return storageLocationSchema.parse(
      await firstValueFrom(
        this.http.post<unknown>(`${API}/storage-locations`, { name }),
      ),
    );
  }

  async deleteLocation(id: string, targetLocationId?: string): Promise<void> {
    const params = targetLocationId ? { targetLocationId } : undefined;
    await firstValueFrom(
      this.http.delete(`${API}/storage-locations/${id}`, { params }),
    );
  }
}
