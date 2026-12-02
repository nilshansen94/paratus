import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductFormService } from './product-form-service';

const ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const product = {
  id: ID,
  name: 'Rice',
  unit: 'kg',
  scope: 'global',
  source: 'manual',
};

describe('ProductFormService', () => {
  let service: ProductFormService;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProductFormService);
    controller = TestBed.inject(HttpTestingController);
  });

  it('creates a new product through the backend', async () => {
    const saving = service.save({
      name: 'Rice',
      unit: 'kg',
      scope: 'household',
    });
    const request = controller.expectOne('/api/v1/products');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Rice',
      unit: 'kg',
      scope: 'household',
    });
    request.flush(product);

    expect((await saving)?.id).toBe(ID);
  });

  it('corrects the loaded product and clears an emptied category', async () => {
    const loading = service.load(ID);
    controller.expectOne(`/api/v1/products/${ID}`).flush(product);
    await loading;

    const saving = service.save({
      name: 'Basmati',
      unit: 'kg',
      scope: 'global',
    });
    const request = controller.expectOne(`/api/v1/products/${ID}`);
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      name: 'Basmati',
      unit: 'kg',
      category: null,
    });
    request.flush({ ...product, name: 'Basmati' });
    await saving;
  });

  it('deletes the loaded product', async () => {
    const loading = service.load(ID);
    controller.expectOne(`/api/v1/products/${ID}`).flush(product);
    await loading;

    const deleting = service.delete();
    const request = controller.expectOne(`/api/v1/products/${ID}`);
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(await deleting).toBe(true);
  });
});
