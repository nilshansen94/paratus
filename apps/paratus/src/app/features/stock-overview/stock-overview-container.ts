import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { ScanMode } from '../scan/scan';
import { StockOverview } from './stock-overview';
import { StockOverviewService } from './stock-overview-service';

@Component({
  selector: 'app-stock-overview-container',
  imports: [StockOverview],
  template: `<app-stock-overview
    [batches]="service.batches()"
    [loading]="service.loading()"
    (productSelected)="openProduct($event)"
    (scanRequested)="openScan($event)"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverviewContainer {
  protected readonly service = inject(StockOverviewService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected openProduct(productId: string): void {
    void this.router.navigate(['/stock', productId]);
  }

  protected openScan(mode: ScanMode): void {
    void this.router.navigate(['/scan'], { queryParams: { mode } });
  }
}
