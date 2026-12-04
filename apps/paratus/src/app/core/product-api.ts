import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  CreateProductRequest,
  Product,
  productSchema,
  RegisterOffProductRequest,
  StorageLocation,
  storageLocationSchema,
  UpdateProductRequest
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

  /** Database lookup only; `null` if the backend does not know the barcode. */
  async lookupByBarcode(barcode: string): Promise<Product | null> {
    try {
      return productSchema.parse(
        await firstValueFrom(
          this.http.get<unknown>(`${API}/products/lookup`, {
            params: { barcode },
          }),
        ),
      );
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /** Stores data fetched from Open Food Facts; returns the catalogue product. */
  async registerOffProduct(
    request: RegisterOffProductRequest,
  ): Promise<Product> {
    return productSchema.parse(
      await firstValueFrom(
        this.http.post<unknown>(`${API}/products/off`, request),
      ),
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
