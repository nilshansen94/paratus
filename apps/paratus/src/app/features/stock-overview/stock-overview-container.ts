import {ChangeDetectionStrategy, Component, inject, input} from '@angular/core';
import { Router } from '@angular/router';
import {LanguageService} from '../language/language-service';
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
    [categories]="service.categories()"
    [categoryId]="categoryId() ?? null"
    [language]="language.language()"
    [selectedLocationId]="service.selectedLocationId()"
    [loading]="service.loading()"
    (locationSelected)="service.selectLocation($event)"
    (folderSelected)="openFolder($event)"
    (assignCategory)="service.assignCategory($event.productIds, $event.choice)"
    (back)="back()"
    (productSelected)="openProduct($event)"
    (scanRequested)="openScan($event)"
    (createLocation)="openLocations()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverviewContainer {
  /** Route param of the category sub page; absent on the top level. */
  readonly categoryId = input<string>();
  protected readonly service = inject(StockOverviewService);
  protected readonly language = inject(LanguageService);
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

  protected openFolder(categoryId: string): void {
    void this.router.navigate(['/stock/category', categoryId]);
  }

  protected back(): void {
    void this.router.navigate(['/stock']);
  }

  protected openLocations(): void {
    void this.router.navigate(['/settings/storage-locations']);
  }

  protected openScan(mode: ScanMode): void {
    void this.router.navigate(['/scan'], { queryParams: { mode } });
  }
}
