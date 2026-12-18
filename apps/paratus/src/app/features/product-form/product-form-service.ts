import { inject, Service, signal } from '@angular/core';
import { Product } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { ProductApi } from '../../core/product-api';
import { SessionService } from '../../core/session-service';
import { StockApi } from '../../core/stock-api';
import { ProductFormValue } from './product-form';

@Service()
export class ProductFormService {
  private readonly stockApi = inject(StockApi);
  private readonly productApi = inject(ProductApi);
  private readonly session = inject(SessionService);

  private readonly productState = signal<Product | null>(null);
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  /** Product being corrected; `null` while creating a new one. */
  readonly product = this.productState.asReadonly();
  readonly isAdmin = this.session.isAdmin;
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  async load(productId: string | undefined): Promise<void> {
    this.productState.set(null);
    if (productId) {
      await this.run(async () => {
        this.productState.set(await this.stockApi.getProduct(productId));
      });
    }
  }

  /** Creates a new product or corrects the loaded one. @returns the saved product, `null` on failure. */
  async save(value: ProductFormValue): Promise<Product | null> {
    const current = this.productState();
    let saved: Product | null = null;
    await this.run(async () => {
      saved = current
        ? await this.productApi.updateProduct(current.id, {
            name: value.name,
            unit: value.unit,
            category: value.category ?? null,
          })
        : await this.productApi.createProduct(value);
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
