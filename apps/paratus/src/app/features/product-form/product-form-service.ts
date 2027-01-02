import { inject, Service, signal } from '@angular/core';
import { Product, ProductCategory } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { ProductCategoryApi } from '../../core/product-category-api';
import { CategoryAssigner } from '../category-picker/category-assigner';
import { ProductApi } from '../../core/product-api';
import { SessionService } from '../../core/session-service';
import { StockApi } from '../../core/stock-api';
import { ProductFormValue } from './product-form';

@Service()
export class ProductFormService {
  private readonly stockApi = inject(StockApi);
  private readonly productApi = inject(ProductApi);
  private readonly categoryApi = inject(ProductCategoryApi);
  private readonly assigner = inject(CategoryAssigner);
  private readonly session = inject(SessionService);

  private readonly productState = signal<Product | null>(null);
  private readonly categoriesState = signal<ProductCategory[]>([]);
  private readonly categoryIdState = signal<string | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  /** Product being corrected; `null` while creating a new one. */
  readonly product = this.productState.asReadonly();
  readonly categories = this.categoriesState.asReadonly();
  /** Household category of the loaded product; `null` if it has none. */
  readonly categoryId = this.categoryIdState.asReadonly();
  readonly isAdmin = this.session.isAdmin;
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(productId: string | undefined): Promise<void> {
    this.productState.set(null);
    this.categoryIdState.set(null);
    await this.run(async () => {
      const [categories, product, batches] = await Promise.all([
        this.categoryApi.list(),
        productId ? this.stockApi.getProduct(productId) : null,
        productId ? this.stockApi.listBatches(productId) : [],
      ]);
      this.categoriesState.set(categories);
      this.productState.set(product);
      this.categoryIdState.set(batches[0]?.categoryId ?? null);
    });
  }

  /** Creates a new product or corrects the loaded one. @returns the saved product, `null` on failure. */
  async save(value: ProductFormValue): Promise<Product | null> {
    const current = this.productState();
    let saved: Product | null = null;
    await this.run(async () => {
      const { categoryChoice, ...fields } = value;
      // A new category is created before the product so a failure never leaves a half-saved product.
      const categoryId = await this.assigner.resolve(
        categoryChoice,
        this.categoriesState(),
      );
      // Only admins may correct product data; members may still set the category.
      const product = current
        ? this.isAdmin()
          ? await this.productApi.updateProduct(current.id, {
              name: fields.name,
              unit: fields.unit,
              amount: fields.amount ?? null,
            })
          : current
        : await this.productApi.createProduct(fields);
      saved = product;
      if (categoryId !== this.categoryIdState()) {
        await this.categoryApi.assign({ productIds: [product.id], categoryId });
      }
    });
    return saved;
  }

  /** @returns `true` if the product was deleted. */
  async delete(): Promise<boolean> {
    const current = this.productState();
    if (current === null) {
      return false;
    }
    return this.run(() => this.productApi.deleteProduct(current.id));
  }

  private async run(action: () => Promise<unknown>): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
