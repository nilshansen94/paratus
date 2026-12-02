import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { StockAdd } from './stock-add';
import { StockAddService } from './stock-add-service';

@Component({
  selector: 'app-stock-add-container',
  imports: [StockAdd],
  template: `<app-stock-add />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockAddContainer {
  protected readonly service = inject(StockAddService);
}
