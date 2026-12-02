import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { StockRemove } from './stock-remove';
import { StockRemoveService } from './stock-remove-service';

@Component({
  selector: 'app-stock-remove-container',
  imports: [StockRemove],
  template: `<app-stock-remove />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockRemoveContainer {
  protected readonly service = inject(StockRemoveService);
}
