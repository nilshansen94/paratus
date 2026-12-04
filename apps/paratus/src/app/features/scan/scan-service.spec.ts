import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  BarcodeScannerService,
  ScannerResult,
} from '../../core/barcode-scanner';
import {
  OffUnavailableError,
  OpenFoodFactsClient,
} from '../../core/open-food-facts-client';
import { ScanService } from './scan-service';

const BARCODE = '4001234567890';
const PRODUCT = {
  id: '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
  name: 'Milk',
  unit: 'l',
  scope: 'global',
  source: 'open-food-facts',
  barcode: BARCODE,
};
const OFF_PRODUCT = { barcode: BARCODE, name: 'Milk', unit: 'l' };

describe('ScanService', () => {
  let service: ScanService;
  let http: HttpTestingController;
  const scanner = { scan: vi.fn<() => Promise<ScannerResult>>() };
  const off = {
    fetchProduct: vi.fn(),
    waitSeconds: () => 0,
  };

  beforeEach(() => {
    scanner.scan.mockReset();
    off.fetchProduct.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BarcodeScannerService, useValue: scanner },
        { provide: OpenFoodFactsClient, useValue: off },
      ],
    });
    service = TestBed.inject(ScanService);
    http = TestBed.inject(HttpTestingController);
  });

  const lookupRequest = () =>
    http.expectOne(
      (r) =>
        r.url === '/api/v1/products/lookup' &&
        r.params.get('barcode') === BARCODE,
    );
  const tick = () => new Promise((resolve) => setTimeout(resolve));

  it('uses the catalogue product without asking Open Food Facts', async () => {
    scanner.scan.mockResolvedValue({ status: 'scanned', barcode: BARCODE });
    const outcome = service.scan('add');
    await tick();
    lookupRequest().flush(PRODUCT);

    expect(await outcome).toMatchObject({ kind: 'product' });
    expect(off.fetchProduct).not.toHaveBeenCalled();
  });

  it('asks Open Food Facts after a 404 and stores the result in the backend', async () => {
    off.fetchProduct.mockResolvedValue(OFF_PRODUCT);
    const outcome = service.lookup('add', BARCODE);
    lookupRequest().flush('', { status: 404, statusText: 'Not Found' });
    await tick();
    const store = http.expectOne('/api/v1/products/off');
    expect(store.request.body).toEqual(OFF_PRODUCT);
    store.flush(PRODUCT);

    expect(await outcome).toMatchObject({
      kind: 'product',
      product: { id: PRODUCT.id },
    });
  });

  it('continues with manual creation when nobody knows the barcode', async () => {
    off.fetchProduct.mockResolvedValue(null);
    const outcome = service.lookup('add', BARCODE);
    lookupRequest().flush('', { status: 404, statusText: 'Not Found' });

    expect(await outcome).toEqual({ kind: 'unknown', barcode: BARCODE });
  });

  it('does not query Open Food Facts when removing stock', async () => {
    const outcome = service.lookup('remove', BARCODE);
    lookupRequest().flush('', { status: 404, statusText: 'Not Found' });

    expect(await outcome).toEqual({ kind: 'none' });
    expect(service.error()).toBe('scan.errors.notInStock');
    expect(off.fetchProduct).not.toHaveBeenCalled();
  });

  it('reports scanner, validation and Open Food Facts problems', async () => {
    scanner.scan.mockResolvedValue({ status: 'denied' });
    await service.scan('add');
    expect(service.error()).toBe('scan.errors.permission');

    scanner.scan.mockResolvedValue({ status: 'cancelled' });
    expect(await service.scan('add')).toEqual({ kind: 'none' });
    expect(service.error()).toBeNull();

    await service.lookup('add', 'abc');
    expect(service.error()).toBe('scan.errors.invalidBarcode');

    off.fetchProduct.mockRejectedValue(new OffUnavailableError('down'));
    const outcome = service.lookup('add', BARCODE);
    lookupRequest().flush('', { status: 404, statusText: 'Not Found' });
    await outcome;
    expect(service.error()).toBe('scan.errors.offUnavailable');
  });
});
