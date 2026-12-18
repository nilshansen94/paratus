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
    [locations]="service.locations()"
    [selectedLocationId]="service.selectedLocationId()"
    [loading]="service.loading()"
    (locationSelected)="service.selectLocation($event)"
    (productSelected)="openProduct($event)"
    (scanRequested)="openScan($event)"
    (createLocation)="openLocations()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverviewContainer {
  protected readonly service = inject(StockOverviewService);
  private readonly router = inject(Router);
  private visited = false;

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  /** Ionic caches pages; reload when the cached overview becomes active again (not on its first visit, the constructor loads then). */
  ionViewWillEnter(): void {
    if (this.visited) {
      void this.service.load();
    }
    this.visited = true;
  }

  protected openProduct(productId: string): void {
    void this.router.navigate(['/stock', productId]);
  }

  protected openLocations(): void {
    void this.router.navigate(['/settings/storage-locations']);
  }

  protected openScan(mode: ScanMode): void {
    void this.router.navigate(['/scan'], { queryParams: { mode } });
  }
}
