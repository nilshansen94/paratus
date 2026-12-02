import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { StockRemove } from './stock-remove';
import { StockRemoveService } from './stock-remove-service';

@Component({
  selector: 'app-stock-remove-container',
  imports: [StockRemove],
  template: `<app-stock-remove
    [product]="service.product()"
    [batches]="service.batches()"
    [zeroBatchId]="service.zeroBatchId()"
    [loading]="service.loading()"
    (remove)="service.remove($event)"
    (deleteBatch)="service.deleteBatch($event)"
    (keepBatch)="service.keepBatch()"
    (cancelled)="close()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockRemoveContainer {
  protected readonly service = inject(StockRemoveService);
  private readonly router = inject(Router);

  /** Bound from the `:productId` route parameter. */
  readonly productId = input.required<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  protected close(): void {
    void this.router.navigate(['/stock', this.productId()]);
  }
}
