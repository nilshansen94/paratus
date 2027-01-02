import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { ProductForm, ProductFormValue } from './product-form';
import { ProductFormService } from './product-form-service';

@Component({
  selector: 'app-product-form-container',
  imports: [ProductForm],
  template: `<app-product-form
    [product]="service.product()"
    [barcode]="barcode() ?? null"
    [categories]="service.categories()"
    [categoryId]="service.categoryId()"
    [isAdmin]="service.isAdmin()"
    [loading]="service.loading()"
    (save)="save($event)"
    (deleteProduct)="delete()"
    (cancelled)="close()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormContainer {
  protected readonly service = inject(ProductFormService);
  private readonly router = inject(Router);
  private visited = false;

  /** Bound from the `productId` query parameter; set when correcting a product. */
  readonly productId = input<string>();
  /** Bound from the `barcode` query parameter; prefills a new product. */
  readonly barcode = input<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  /** Ionic caches pages; reload when a cached page becomes active again (not on its first visit, the constructor loads then). */
  ionViewWillEnter(): void {
    if (this.visited) {
      void this.service.load(this.productId());
    }
    this.visited = true;
  }

  protected async save(value: ProductFormValue): Promise<void> {
    const wasCorrection = this.service.product() !== null;
    const product = await this.service.save(value);
    if (product) {
      // A new product continues with adding stock; a correction returns to the detail view.
      await this.router.navigate(
        wasCorrection ? ['/stock', product.id] : ['/stock', product.id, 'add'],
      );
    }
  }

  protected async delete(): Promise<void> {
    if (await this.service.delete()) {
      await this.router.navigate(['/stock']);
    }
  }

  protected close(): void {
    const productId = this.productId();
    void this.router.navigate(productId ? ['/stock', productId] : ['/stock']);
  }
}
