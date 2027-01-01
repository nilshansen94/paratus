import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {Router} from '@angular/router';
import {notifyOnError} from '../../core/notification-service';
import {ProductCategories} from './product-categories';
import {ProductCategoriesService} from './product-categories-service';

@Component({
  selector: 'app-product-categories-container',
  imports: [ProductCategories],
  template: `<app-product-categories
    [categories]="service.categories()"
    [loading]="service.loading()"
    (addCategory)="service.add($event)"
    (renameCategory)="service.rename($event)"
    (deleteCategory)="service.delete($event)"
    (back)="back()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCategoriesContainer {
  protected readonly service = inject(ProductCategoriesService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
