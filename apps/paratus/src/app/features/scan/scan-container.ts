import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { Scan, ScanMode } from './scan';
import { ScanService } from './scan-service';

@Component({
  selector: 'app-scan-container',
  imports: [Scan],
  template: `<app-scan
    [mode]="mode()"
    (back)="close()"
    (chooseFromStock)="close()"
    (withoutBarcode)="createProduct()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScanContainer {
  protected readonly service = inject(ScanService);
  private readonly router = inject(Router);

  /** Bound from the `mode` query parameter; anything but `remove` means add. */
  readonly mode = input<ScanMode, unknown>('add', {
    transform: (value) => (value === 'remove' ? 'remove' : 'add'),
  });

  protected close(): void {
    void this.router.navigate(['/stock']);
  }

  protected createProduct(): void {
    void this.router.navigate(['/product-form']);
  }
}
