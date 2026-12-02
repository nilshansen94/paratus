import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { ProductDetail } from './product-detail';
import { ProductDetailService } from './product-detail-service';

@Component({
  selector: 'app-product-detail-container',
  imports: [ProductDetail],
  template: `<app-product-detail
    [product]="service.product()"
    [batches]="service.batches()"
    [locations]="service.locations()"
    [isAdmin]="service.isAdmin()"
    [loading]="service.loading()"
    (back)="back()"
    (addStock)="addStock()"
    (editProduct)="editProduct()"
    (changeQuantity)="service.changeQuantity($event.batchId, $event.quantity)"
    (deleteBatch)="service.deleteBatch($event)"
    (moveBatch)="service.moveBatch($event.batchId, $event.locationId)"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailContainer {
  protected readonly service = inject(ProductDetailService);
  private readonly router = inject(Router);

  /** Bound from the `:productId` route parameter. */
  readonly productId = input.required<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  protected back(): void {
    void this.router.navigate(['/stock']);
  }

  protected addStock(): void {
    void this.router.navigate(['/stock', this.productId(), 'add']);
  }

  protected editProduct(): void {
    void this.router.navigate(['/product-form'], {
      queryParams: { productId: this.productId() },
    });
  }
}
