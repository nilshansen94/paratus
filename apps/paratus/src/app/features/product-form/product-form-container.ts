import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ProductForm } from './product-form';
import { ProductFormService } from './product-form-service';

@Component({
  selector: 'app-product-form-container',
  imports: [ProductForm],
  template: `<app-product-form (cancelled)="close()" />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormContainer {
  protected readonly service = inject(ProductFormService);
  private readonly router = inject(Router);

  protected close(): void {
    void this.router.navigate(['/stock']);
  }
}
