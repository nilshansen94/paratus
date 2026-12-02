import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Scan } from './scan';
import { ScanService } from './scan-service';

@Component({
  selector: 'app-scan-container',
  imports: [Scan],
  template: `<app-scan />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScanContainer {
  protected readonly service = inject(ScanService);
}
