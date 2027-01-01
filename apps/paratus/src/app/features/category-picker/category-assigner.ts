import {inject, Service} from '@angular/core';
import {ProductCategory} from '@paratus/shared';
import {ProductCategoryApi} from '../../core/product-category-api';
import {CategoryChoice} from './category-picker';

/** Turns a picker choice into a category and assigns products to it. */
@Service()
export class CategoryAssigner {
  private readonly api = inject(ProductCategoryApi);

  /** Creates the category of a "new" choice; an existing category with the same name (ignoring case) is reused. */
  async resolve(
    choice: CategoryChoice,
    known: readonly ProductCategory[],
  ): Promise<string | null> {
    if (choice.newName === null) {
      return choice.categoryId;
    }
    const name = choice.newName.toLowerCase();
    const existing = known.find(
      (category) => category.name.toLowerCase() === name,
    );
    return (existing ?? (await this.api.create(choice.newName))).id;
  }

  async assign(
    productIds: string[],
    choice: CategoryChoice,
    known: readonly ProductCategory[],
  ): Promise<void> {
    const categoryId = await this.resolve(choice, known);
    await this.api.assign({productIds, categoryId});
  }
}
