import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { StockOverview } from './stock-overview';
import { StockOverviewService } from './stock-overview-service';

@Component({
  selector: 'app-stock-overview-container',
  imports: [StockOverview],
  template: `<app-stock-overview />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverviewContainer {
  protected readonly service = inject(StockOverviewService);
}
