import {inject, Service, signal} from '@angular/core';
import {ProductCategory} from '@paratus/shared';
import {errorKeyOf} from '../../core/api';
import {ProductCategoryApi} from '../../core/product-category-api';
import {RenameCategoryValue} from './product-categories';

@Service()
export class ProductCategoriesService {
  private readonly api = inject(ProductCategoryApi);

  private readonly categoriesState = signal<ProductCategory[]>([]);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  /** Sorted by name. */
  readonly categories = this.categoriesState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  load(): Promise<void> {
    return this.run(async () => undefined);
  }

  add(name: string): Promise<void> {
    return this.run(async () => {
      await this.api.create(name);
    });
  }

  rename(value: RenameCategoryValue): Promise<void> {
    return this.run(async () => {
      await this.api.rename(value.id, value.name);
    });
  }

  /** Products of the category keep their stock and become uncategorized. */
  delete(id: string): Promise<void> {
    return this.run(() => this.api.delete(id));
  }

  /** Runs the change, then reloads the categories. */
  private async run(change: () => Promise<void>): Promise<void> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await change();
      const categories = await this.api.list();
      this.categoriesState.set(
        [...categories].sort((a, b) => a.name.localeCompare(b.name)),
      );
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }
}
