import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { StockRemove, StockRemoveValue } from './stock-remove';
import { StockRemoveService } from './stock-remove-service';

@Component({
  selector: 'app-stock-remove-container',
  imports: [StockRemove],
  template: `<app-stock-remove
    [product]="service.product()"
    [batches]="service.batches()"
    [zeroBatchId]="service.zeroBatchId()"
    [loading]="service.loading()"
    (remove)="remove($event)"
    (deleteBatch)="deleteBatch($event)"
    (keepBatch)="keepBatch()"
    (cancelled)="close()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockRemoveContainer {
  protected readonly service = inject(StockRemoveService);
  private readonly router = inject(Router);
  private visited = false;

  /** Bound from the `:productId` route parameter. */
  readonly productId = input.required<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  protected async remove(value: StockRemoveValue): Promise<void> {
    if (await this.service.remove(value)) {
      this.close();
    }
  }

  protected keepBatch(): void {
    this.service.keepBatch();
    this.close();
  }

  protected async deleteBatch(batchId: string): Promise<void> {
    if (await this.service.deleteBatch(batchId)) {
      this.close();
    }
  }

  /** Ionic caches pages; reload when a cached page becomes active again (not on its first visit, the constructor loads then). */
  ionViewWillEnter(): void {
    if (this.visited) {
      void this.service.load(this.productId());
    }
    this.visited = true;
  }

  protected close(): void {
    void this.router.navigate(['/stock', this.productId()]);
  }
}
