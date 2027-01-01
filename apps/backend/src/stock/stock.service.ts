import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {DataSource, In} from 'typeorm';
import {
  CreateStockBatchRequest,
  getExpiryStatus,
  StockBatch,
  StockBatchDetail,
  UpdateStockBatchRequest,
} from '@paratus/shared';
import { MemberContext } from '../auth/auth-context';
import { today } from '../common/db-errors';
import {ProductCategoryAssignmentEntity} from '../product-categories/product-category.entities';
import { ProductEntity } from '../products/product.entity';
import { findVisibleProduct, toProduct } from '../products/products.service';
import { StorageLocationEntity } from '../storage-locations/storage-location.entity';
import { moveBatch } from './batch-merge';
import { StockBatchEntity } from './stock-batch.entity';

const toBatch = (entity: StockBatchEntity): StockBatch => ({
  id: entity.id,
  productId: entity.productId,
  locationId: entity.locationId,
  expiryDate: entity.expiryDate,
  quantity: entity.quantity,
});

@Injectable()
export class StockService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(
    user: MemberContext,
    productId?: string,
  ): Promise<StockBatchDetail[]> {
    const manager = this.dataSource.manager;
    const batches = await manager.find(StockBatchEntity, {
      where: { householdId: user.householdId, ...(productId && { productId }) },
      order: { expiryDate: 'ASC', id: 'ASC' },
    });
    if (batches.length === 0) return [];
    const productIds = [...new Set(batches.map((batch) => batch.productId))];
    const [products, locations, assignments] = await Promise.all([
      manager.findBy(
        ProductEntity,
        productIds.map((id) => ({id})),
      ),
      manager.findBy(StorageLocationEntity, { householdId: user.householdId }),
      manager.findBy(ProductCategoryAssignmentEntity, {
        householdId: user.householdId,
        productId: In(productIds),
      }),
    ]);
    const productById = new Map(products.map((p) => [p.id, toProduct(p)]));
    const locationById = new Map(locations.map((l) => [l.id, l]));
    const categoryByProduct = new Map(
      assignments.map((a) => [a.productId, a.categoryId]),
    );
    const now = today();
    return batches.flatMap((batch) => {
      const product = productById.get(batch.productId);
      const location = locationById.get(batch.locationId);
      const categoryId = categoryByProduct.get(batch.productId);
      return product && location
        ? [
            {
              ...toBatch(batch),
              product,
              location: { id: location.id, name: location.name },
              expiryStatus: getExpiryStatus(batch.expiryDate, now),
              ...(categoryId ? {categoryId} : {}),
            },
          ]
        : [];
    });
  }

  /** Adds stock; merges into the batch with the same product, location and expiry date. */
  async create(
    user: MemberContext,
    request: CreateStockBatchRequest,
  ): Promise<StockBatch> {
    return this.dataSource.transaction(async (manager) => {
      const product = await findVisibleProduct(
        manager,
        user.householdId,
        request.productId,
      );
      const location = await manager.findOneBy(StorageLocationEntity, {
        id: request.locationId,
        householdId: user.householdId,
      });
      if (!product) throw new NotFoundException('Product not found');
      if (!location) throw new NotFoundException('Location not found');
      const rows: StockBatchEntity[] = await manager.query(
        `INSERT INTO stock_batches (household_id, product_id, location_id, expiry_date, quantity, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (household_id, product_id, location_id, expiry_date)
         DO UPDATE SET quantity = stock_batches.quantity + EXCLUDED.quantity
         RETURNING id, product_id AS "productId", location_id AS "locationId",
                   expiry_date::text AS "expiryDate", quantity`,
        [
          user.householdId,
          request.productId,
          request.locationId,
          request.expiryDate,
          request.quantity,
          user.userId,
        ],
      );
      return toBatch(rows[0]);
    });
  }

  async update(
    user: MemberContext,
    id: string,
    request: UpdateStockBatchRequest,
  ): Promise<StockBatch> {
    return this.dataSource.transaction(async (manager) => {
      let batch = await manager.findOne(StockBatchEntity, {
        where: { id, householdId: user.householdId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!batch) throw new NotFoundException();
      if (request.locationId !== undefined) {
        const location = await manager.findOneBy(StorageLocationEntity, {
          id: request.locationId,
          householdId: user.householdId,
        });
        if (!location) throw new NotFoundException('Location not found');
      }
      if (request.quantity !== undefined) {
        batch.quantity = request.quantity;
        batch = await manager.save(StockBatchEntity, batch);
      }
      if (request.locationId !== undefined) {
        batch = await moveBatch(manager, batch, request.locationId);
      }
      return toBatch(batch);
    });
  }

  /** Deletes a batch; a household-private product without any remaining batch goes with it. Global products stay. */
  async delete(user: MemberContext, id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const batch = await manager.findOneBy(StockBatchEntity, {
        id,
        householdId: user.householdId,
      });
      if (!batch) throw new NotFoundException();
      await manager.delete(StockBatchEntity, { id });
      const remaining = await manager.existsBy(StockBatchEntity, {
        productId: batch.productId,
      });
      if (!remaining) {
        await manager.delete(ProductEntity, {
          id: batch.productId,
          scope: 'household',
          householdId: user.householdId,
        });
      }
    });
  }
}
