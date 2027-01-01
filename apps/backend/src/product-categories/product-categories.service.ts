import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {InjectDataSource} from '@nestjs/typeorm';
import {Brackets, DataSource} from 'typeorm';
import {AssignProductCategoryRequest, ProductCategory} from '@paratus/shared';
import {MemberContext} from '../auth/auth-context';
import {isUniqueViolation} from '../common/db-errors';
import {ProductEntity} from '../products/product.entity';
import {
  ProductCategoryAssignmentEntity,
  ProductCategoryEntity,
} from './product-category.entities';

const toCategory = (entity: ProductCategoryEntity): ProductCategory => ({
  id: entity.id,
  name: entity.name,
});

@Injectable()
export class ProductCategoriesService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(user: MemberContext): Promise<ProductCategory[]> {
    const categories = await this.dataSource.manager.find(
      ProductCategoryEntity,
      {where: {householdId: user.householdId}, order: {name: 'ASC'}},
    );
    return categories.map(toCategory);
  }

  async create(user: MemberContext, name: string): Promise<ProductCategory> {
    try {
      return toCategory(
        await this.dataSource.manager.save(ProductCategoryEntity, {
          householdId: user.householdId,
          name,
        }),
      );
    } catch (error) {
      throw this.mapDuplicate(error);
    }
  }

  async rename(
    user: MemberContext,
    id: string,
    name: string,
  ): Promise<ProductCategory> {
    const category = await this.dataSource.manager.findOneBy(
      ProductCategoryEntity,
      {id, householdId: user.householdId},
    );
    if (!category) throw new NotFoundException();
    try {
      category.name = name;
      return toCategory(
        await this.dataSource.manager.save(ProductCategoryEntity, category),
      );
    } catch (error) {
      throw this.mapDuplicate(error);
    }
  }

  /** Its products lose the category (the assignments cascade); stock stays untouched. */
  async delete(user: MemberContext, id: string): Promise<void> {
    const result = await this.dataSource.manager.delete(ProductCategoryEntity, {
      id,
      householdId: user.householdId,
    });
    if (!result.affected) throw new NotFoundException();
  }

  /** Puts the products into the category, or removes them from theirs if `categoryId` is `null`. */
  async assign(
    user: MemberContext,
    request: AssignProductCategoryRequest,
  ): Promise<void> {
    const productIds = [...new Set(request.productIds)];
    const {categoryId} = request;
    await this.dataSource.transaction(async (manager) => {
      if (categoryId !== null) {
        const exists = await manager.existsBy(ProductCategoryEntity, {
          id: categoryId,
          householdId: user.householdId,
        });
        if (!exists) throw new NotFoundException('Category not found');
      }
      const visible = await manager
      .getRepository(ProductEntity)
      .createQueryBuilder('product')
      .where('product.id IN (:...productIds)', {productIds})
      .andWhere(
        new Brackets((qb) =>
          qb
          .where('product.scope = :global', {global: 'global'})
          .orWhere('product.household_id = :householdId', {
            householdId: user.householdId,
          }),
        ),
      )
      .getCount();
      if (visible !== productIds.length) {
        throw new NotFoundException('Product not found');
      }
      if (categoryId === null) {
        await manager
        .createQueryBuilder()
        .delete()
        .from(ProductCategoryAssignmentEntity)
        .where('household_id = :householdId', {
          householdId: user.householdId,
        })
        .andWhere('product_id IN (:...productIds)', {productIds})
        .execute();
        return;
      }
      await manager
      .createQueryBuilder()
      .insert()
      .into(ProductCategoryAssignmentEntity)
      .values(
        productIds.map((productId) => ({
          householdId: user.householdId,
          productId,
          categoryId,
        })),
      )
      .orUpdate(['category_id'], ['household_id', 'product_id'])
      .execute();
    });
  }

  private mapDuplicate(error: unknown): unknown {
    return isUniqueViolation(error)
      ? new ConflictException('A category with this name exists')
      : error;
  }
}
