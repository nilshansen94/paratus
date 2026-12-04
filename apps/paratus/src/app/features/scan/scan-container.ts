import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
} from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { Scan, ScanMode } from './scan';
import { ScanOutcome, ScanService } from './scan-service';

@Component({
  selector: 'app-scan-container',
  imports: [Scan],
  template: `<app-scan
    [mode]="mode()"
    [loading]="service.loading()"
    [waitSeconds]="service.waitSeconds()"
    (scanRequested)="scan()"
    (barcodeEntered)="lookup($event)"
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

  constructor() {
    notifyOnError(this.service.error);
  }

  protected async scan(): Promise<void> {
    await this.open(await this.service.scan(this.mode()));
  }

  protected async lookup(barcode: string): Promise<void> {
    await this.open(await this.service.lookup(this.mode(), barcode));
  }

  protected close(): void {
    void this.router.navigate(['/stock']);
  }

  protected createProduct(): void {
    void this.router.navigate(['/product-form']);
  }

  private async open(outcome: ScanOutcome): Promise<void> {
    switch (outcome.kind) {
      case 'product':
        await this.router.navigate([
          '/stock',
          outcome.product.id,
          this.mode() === 'remove' ? 'remove' : 'add',
        ]);
        break;
      case 'unknown':
        await this.router.navigate(['/product-form'], {
          queryParams: { barcode: outcome.barcode },
        });
        break;
    }
  }
}
