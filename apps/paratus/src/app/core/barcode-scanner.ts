import { Service } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import {
  BarcodeFormat,
  BarcodeScanner,
  GoogleBarcodeScannerModuleInstallState,
} from '@capacitor-mlkit/barcode-scanning';

export type ScannerResult =
  | { status: 'scanned'; barcode: string }
  | { status: 'cancelled' }
  | { status: 'unsupported' }
  | { status: 'denied' };

const FORMATS = [
  BarcodeFormat.Ean13,
  BarcodeFormat.Ean8,
  BarcodeFormat.UpcA,
  BarcodeFormat.UpcE,
];

/** Wraps `@capacitor-mlkit/barcode-scanning`; the only place that touches the plugin. */
@Service()
export class BarcodeScannerService {
  async scan(): Promise<ScannerResult> {
    if (!(await this.isSupported())) {
      return { status: 'unsupported' };
    }
    const { camera } = await BarcodeScanner.requestPermissions();
    if (camera !== 'granted' && camera !== 'limited') {
      return { status: 'denied' };
    }
    try {
      await this.ensureGoogleScannerModule();
      const { barcodes } = await BarcodeScanner.scan({ formats: FORMATS });
      const barcode = barcodes[0]?.rawValue?.trim();
      return barcode ? { status: 'scanned', barcode } : { status: 'cancelled' };
    } catch (error) {
      // The plugin rejects when the user closes the scanner.
      if (
        String((error as Error)?.message)
          .toLowerCase()
          .includes('cancel')
      ) {
        return { status: 'cancelled' };
      }
      throw error;
    }
  }

  private async isSupported(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return false;
    return (await BarcodeScanner.isSupported()).supported;
  }

  /** Android scans with Google's code scanner module, which is installed on demand. */
  private async ensureGoogleScannerModule(): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') return;
    const { available } =
      await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
    if (available) return;
    let resolve!: () => void;
    let reject!: (error: Error) => void;
    const completed = new Promise<void>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    const handle = await BarcodeScanner.addListener(
      'googleBarcodeScannerModuleInstallProgress',
      ({ state }) => {
        if (state === GoogleBarcodeScannerModuleInstallState.COMPLETED) {
          resolve();
        } else if (
          state === GoogleBarcodeScannerModuleInstallState.FAILED ||
          state === GoogleBarcodeScannerModuleInstallState.CANCELED
        ) {
          reject(new Error('Google barcode scanner install failed'));
        }
      },
    );
    try {
      await BarcodeScanner.installGoogleBarcodeScannerModule();
      await completed;
    } finally {
      await handle.remove();
    }
  }
}
