import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ProductForm } from './product-form';
import { ProductFormService } from './product-form-service';

@Component({
  selector: 'app-product-form-container',
  imports: [ProductForm],
  template: `<app-product-form />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductFormContainer {
  protected readonly service = inject(ProductFormService);
}
