import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  CreateStockBatchRequest,
  Product,
  productSchema,
  StockBatchDetail,
  stockBatchDetailSchema,
  StorageLocation,
  storageLocationSchema,
  UpdateStockBatchRequest,
} from '@paratus/shared';
import { firstValueFrom, Subject } from 'rxjs';
import { z } from 'zod';
import { API } from './api';

/** Typed client for the stock-related endpoints of the backend. Responses are validated with the shared zod schemas. */
@Service()
export class StockApi {
  private readonly http = inject(HttpClient);
  private readonly changes = new Subject<void>();
  /** Emits after a batch was created, changed or deleted. */
  readonly changed$ = this.changes.asObservable();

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
    this.changes.next();
  }

  async updateBatch(
    id: string,
    request: UpdateStockBatchRequest,
  ): Promise<void> {
    await firstValueFrom(
      this.http.patch(`${API}/stock-batches/${id}`, request),
    );
    this.changes.next();
  }

  async deleteBatch(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/stock-batches/${id}`));
    this.changes.next();
  }
}
