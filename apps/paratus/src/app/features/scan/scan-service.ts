import { inject, Service, signal } from '@angular/core';
import { barcodeSchema, Product } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import { BarcodeScannerService } from '../../core/barcode-scanner';
import { OffUnavailableError, OpenFoodFactsClient } from '../../core/open-food-facts-client';
import { ProductApi } from '../../core/product-api';
import { ScanMode } from './scan';

/** What the page should do after a scan or manual lookup. */
export type ScanOutcome =
  | { kind: 'product'; product: Product }
  /** Unknown everywhere: continue with manual creation. */
  | { kind: 'unknown'; barcode: string }
  /** Nothing was scanned (cancelled, failed or invalid). */
  | { kind: 'none' };

@Service()
export class ScanService {
  private readonly scanner = inject(BarcodeScannerService);
  private readonly products = inject(ProductApi);
  private readonly off = inject(OpenFoodFactsClient);

  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly loading = this.loadingState.asReadonly();
  /** Seconds until Open Food Facts may be asked again; 0 when not waiting. */
  readonly waitSeconds = this.off.waitSeconds;
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  /** Opens the camera, then resolves the scanned barcode. */
  async scan(mode: ScanMode): Promise<ScanOutcome> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      const result = await this.scanner.scan();
      switch (result.status) {
        case 'scanned':
          return await this.resolve(mode, result.barcode);
        case 'unsupported':
          return this.fail('scan.errors.unsupported');
        case 'denied':
          return this.fail('scan.errors.permission');
        default:
          return { kind: 'none' };
      }
    } catch (error) {
      return this.fail(this.errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }

  /** Resolves a manually entered barcode. */
  async lookup(mode: ScanMode, barcode: string): Promise<ScanOutcome> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      return await this.resolve(mode, barcode);
    } catch (error) {
      return this.fail(this.errorKeyOf(error));
    } finally {
      this.loadingState.set(false);
    }
  }

  /**
   * The backend knows its catalogue; only if it answers 404 is Open Food Facts
   * asked, and the result is handed to the backend to be stored. Removing stock
   * never needs a new catalogue entry, so it skips Open Food Facts.
   */
  private async resolve(mode: ScanMode, input: string): Promise<ScanOutcome> {
    const parsed = barcodeSchema.safeParse(input.trim());
    if (!parsed.success) {
      return this.fail('scan.errors.invalidBarcode');
    }
    const barcode = parsed.data;
    const known = await this.products.lookupByBarcode(barcode);
    if (known) {
      return { kind: 'product', product: known };
    }
    if (mode === 'remove') {
      return this.fail('scan.errors.notInStock');
    }
    const offProduct = await this.off.fetchProduct(barcode);
    if (!offProduct) {
      return { kind: 'unknown', barcode };
    }
    return {
      kind: 'product',
      product: await this.products.registerOffProduct(offProduct),
    };
  }

  private errorKeyOf(error: unknown): string {
    return error instanceof OffUnavailableError
      ? 'scan.errors.offUnavailable'
      : errorKeyOf(error);
  }

  private fail(key: string): ScanOutcome {
    this.errorState.set(key);
    return { kind: 'none' };
  }
}
