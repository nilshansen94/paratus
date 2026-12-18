import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { Brackets, DataSource, EntityManager } from 'typeorm';
import {
  createProductRequestSchema,
  ListProductsQuery,
  Product,
  registerOffProductRequestSchema,
  UpdateProductRequest,
} from '@paratus/shared';
import { z } from 'zod';
import { MemberContext } from '../auth/auth-context';
import { StockBatchEntity } from '../stock/stock-batch.entity';
import { ProductEntity } from './product.entity';

const LIST_LIMIT = 100;

export function toProduct(entity: ProductEntity): Product {
  return {
    id: entity.id,
    name: entity.name,
    unit: entity.unit,
    scope: entity.scope,
    source: entity.source,
    ...(entity.barcode ? { barcode: entity.barcode } : {}),
    ...(entity.category ? { category: entity.category } : {}),
    ...(entity.brand ? { brand: entity.brand } : {}),
    ...(entity.quantityText ? { quantityText: entity.quantityText } : {}),
    ...(entity.ingredients ? { ingredients: entity.ingredients } : {}),
    ...(entity.nutriScore ? { nutriScore: entity.nutriScore } : {}),
    ...(entity.allergens?.length ? { allergens: entity.allergens } : {}),
    ...(entity.imageUrl ? { imageUrl: entity.imageUrl } : {}),
  };
}

/** Finds a product the household may see: global or private to this household. */
export function findVisibleProduct(
  manager: EntityManager,
  householdId: string,
  id: string,
): Promise<ProductEntity | null> {
  return manager
    .getRepository(ProductEntity)
    .createQueryBuilder('product')
    .where('product.id = :id', { id })
    .andWhere(
      new Brackets((qb) =>
        qb
          .where('product.scope = :global', { global: 'global' })
          .orWhere('product.household_id = :householdId', { householdId }),
      ),
    )
    .getOne();
}

/** Finds a visible product by barcode; the household's own product wins over the global one. */
async function findVisibleByBarcode(
  manager: EntityManager,
  householdId: string,
  barcode: string,
): Promise<ProductEntity | null> {
  return manager
    .getRepository(ProductEntity)
    .createQueryBuilder('product')
    .where('product.barcode = :barcode', { barcode })
    .andWhere(
      new Brackets((qb) =>
        qb
          .where('product.scope = :global', { global: 'global' })
          .orWhere('product.household_id = :householdId', { householdId }),
      ),
    )
    .orderBy('product.scope', 'DESC')
    .addOrderBy('product.created_at', 'ASC')
    .getOne();
}

@Injectable()
export class ProductsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(
    user: MemberContext,
    query: ListProductsQuery,
  ): Promise<Product[]> {
    const qb = this.dataSource
      .getRepository(ProductEntity)
      .createQueryBuilder('product')
      .where(
        new Brackets((inner) =>
          inner
            .where('product.scope = :global', { global: 'global' })
            .orWhere('product.household_id = :householdId', {
              householdId: user.householdId,
            }),
        ),
      );
    if (query.barcode) {
      qb.andWhere('product.barcode = :barcode', { barcode: query.barcode });
    }
    if (query.search) {
      const escaped = query.search.replace(/[\\%_]/g, '\\$&');
      qb.andWhere('product.name ILIKE :search', { search: `%${escaped}%` });
    }
    const products = await qb
      .orderBy('product.name', 'ASC')
      .limit(LIST_LIMIT)
      .getMany();
    return products.map(toProduct);
  }

  async get(user: MemberContext, id: string): Promise<Product> {
    const product = await findVisibleProduct(
      this.dataSource.manager,
      user.householdId,
      id,
    );
    if (!product) throw new NotFoundException();
    return toProduct(product);
  }

  /** Database only; Open Food Facts is queried by the client after a 404. */
  async lookup(user: MemberContext, barcode: string): Promise<Product> {
    const product = await findVisibleByBarcode(
      this.dataSource.manager,
      user.householdId,
      barcode,
    );
    if (!product) throw new NotFoundException();
    return toProduct(product);
  }

  /**
   * Stores Open Food Facts data fetched by the client as a global catalogue
   * product. A product the household can already see is returned unchanged.
   */
  async registerOff(
    user: MemberContext,
    request: z.output<typeof registerOffProductRequestSchema>,
  ): Promise<Product> {
    const { manager } = this.dataSource;
    const existing = await findVisibleByBarcode(
      manager,
      user.householdId,
      request.barcode,
    );
    if (existing) return toProduct(existing);
    await manager
      .createQueryBuilder()
      .insert()
      .into(ProductEntity)
      .values({
        barcode: request.barcode,
        name: request.name,
        unit: request.unit,
        category: request.category ?? null,
        brand: request.brand ?? null,
        quantityText: request.quantityText ?? null,
        ingredients: request.ingredients ?? null,
        nutriScore: request.nutriScore ?? null,
        allergens: request.allergens ?? null,
        imageUrl: request.imageUrl ?? null,
        scope: 'global',
        householdId: null,
        source: 'open-food-facts',
        createdBy: user.userId,
      })
      .orIgnore()
      .execute();
    // A concurrent request may have won the unique index; read what is stored.
    const stored = await findVisibleByBarcode(
      manager,
      user.householdId,
      request.barcode,
    );
    if (!stored) throw new NotFoundException();
    return toProduct(stored);
  }

  async create(
    user: MemberContext,
    request: z.output<typeof createProductRequestSchema>,
  ): Promise<Product> {
    const product = await this.dataSource.manager.save(ProductEntity, {
      name: request.name,
      unit: request.unit,
      barcode: request.barcode ?? null,
      category: request.category ?? null,
      scope: 'household',
      householdId: user.householdId,
      source: 'manual',
      createdBy: user.userId,
    });
    return toProduct(product);
  }

  /** Admins may correct any visible product, including global and cached ones. */
  async update(
    user: MemberContext,
    id: string,
    request: UpdateProductRequest,
  ): Promise<Product> {
    const product = await findVisibleProduct(
      this.dataSource.manager,
      user.householdId,
      id,
    );
    if (!product) throw new NotFoundException();
    if (request.name !== undefined) product.name = request.name;
    if (request.unit !== undefined) product.unit = request.unit;
    if (request.barcode !== undefined) product.barcode = request.barcode;
    if (request.category !== undefined) product.category = request.category;
    return toProduct(
      await this.dataSource.manager.save(ProductEntity, product),
    );
  }

  /** Products that still have stock (in any household) cannot be deleted. */
  async delete(user: MemberContext, id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const product = await findVisibleProduct(manager, user.householdId, id);
      if (!product) throw new NotFoundException();
      const inUse = await manager.existsBy(StockBatchEntity, {
        productId: id,
      });
      if (inUse) throw new ConflictException('Product still has stock entries');
      await manager.delete(ProductEntity, { id });
    });
  }
}
