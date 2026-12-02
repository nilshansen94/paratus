import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import {
  CreateStockBatchRequest,
  Product,
  StockBatchDetail,
  StorageLocation,
  UpdateStockBatchRequest,
  productSchema,
  stockBatchDetailSchema,
  storageLocationSchema,
} from '@paratus/shared';
import { firstValueFrom } from 'rxjs';
import { z } from 'zod';

const API = '/api/v1';

/** Maps a failed request to the translation key shown in the error toast. */
export function errorKeyOf(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'errors.network';
    if (error.status === 403) return 'errors.forbidden';
  }
  return 'errors.generic';
}

/** Typed client for the stock-related endpoints of the backend. Responses are validated with the shared zod schemas. */
@Service()
export class StockApi {
  private readonly http = inject(HttpClient);

  async listBatches(productId?: string): Promise<StockBatchDetail[]> {
    const params = productId ? { productId } : undefined;
    const body = await firstValueFrom(
      this.http.get<unknown>(`${API}/stock-batches`, { params }),
    );
    return z.array(stockBatchDetailSchema).parse(body);
  }

  async listLocations(): Promise<StorageLocation[]> {
    const body = await firstValueFrom(
      this.http.get<unknown>(`${API}/storage-locations`),
    );
    return z.array(storageLocationSchema).parse(body);
  }

  async getProduct(id: string): Promise<Product> {
    const body = await firstValueFrom(
      this.http.get<unknown>(`${API}/products/${id}`),
    );
    return productSchema.parse(body);
  }

  async createBatch(request: CreateStockBatchRequest): Promise<void> {
    await firstValueFrom(this.http.post(`${API}/stock-batches`, request));
  }

  async updateBatch(
    id: string,
    request: UpdateStockBatchRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${API}/stock-batches/${id}`, request),
    );
  }

  async deleteBatch(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/stock-batches/${id}`));
  }
}
