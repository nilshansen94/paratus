import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { StockAdd, StockAddValue } from './stock-add';
import { StockAddService } from './stock-add-service';

@Component({
  selector: 'app-stock-add-container',
  imports: [StockAdd],
  template: `<app-stock-add
    [product]="service.product()"
    [locations]="service.locations()"
    [defaultLocationId]="service.defaultLocationId()"
    [loading]="service.loading()"
    (save)="save($event)"
    (cancelled)="close()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockAddContainer {
  protected readonly service = inject(StockAddService);
  private readonly router = inject(Router);

  /** Bound from the `:productId` route parameter. */
  readonly productId = input.required<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  protected async save(value: StockAddValue): Promise<void> {
    if (await this.service.add(this.productId(), value)) {
      this.close();
    }
  }

  protected close(): void {
    void this.router.navigate(['/stock', this.productId()]);
  }
}
