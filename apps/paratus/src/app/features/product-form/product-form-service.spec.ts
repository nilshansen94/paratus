import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { SessionService } from '../../core/session-service';
import { ProductFormService } from './product-form-service';

const CATEGORY_ID = '7a1d2c3b-5e4f-4a6b-9c8d-0e1f2a3b4c5d';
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
  const admin = signal(true);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: SessionService, useValue: { isAdmin: admin } },
      ],
    });
    admin.set(true);
    service = TestBed.inject(ProductFormService);
    controller = TestBed.inject(HttpTestingController);
  });

  const NONE = { categoryId: null, newName: null };

  it('creates a new product through the backend', async () => {
    const saving = service.save({
      name: 'Rice',
      unit: 'kg',
      amount: 2,
      categoryChoice: NONE,
    });
    const request = await vi.waitFor(() =>
      controller.expectOne('/api/v1/products'),
    );
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      name: 'Rice',
      unit: 'kg',
      amount: 2,
    });
    request.flush(product);

    expect((await saving)?.id).toBe(ID);
    controller.verify();
  });

  it('creates a new category and assigns the new product to it', async () => {
    const saving = service.save({
      name: 'Rice',
      unit: 'kg',
      categoryChoice: { categoryId: null, newName: 'Grains' },
    });
    const created = controller.expectOne('/api/v1/product-categories');
    expect(created.request.body).toEqual({ name: 'Grains' });
    created.flush({ id: CATEGORY_ID, name: 'Grains' });
    await vi.waitFor(() =>
      controller.expectOne('/api/v1/products').flush(product),
    );
    const assign = await vi.waitFor(() =>
      controller.expectOne('/api/v1/product-categories/assignments'),
    );
    expect(assign.request.body).toEqual({
      productIds: [ID],
      categoryId: CATEGORY_ID,
    });
    assign.flush(null);
    await saving;
  });

  async function loadProduct(): Promise<void> {
    const loading = service.load(ID);
    controller.expectOne('/api/v1/product-categories').flush([]);
    controller.expectOne(`/api/v1/products/${ID}`).flush(product);
    controller.expectOne(`/api/v1/stock-batches?productId=${ID}`).flush([]);
    await loading;
  }

  it('lets an admin correct the loaded product', async () => {
    await loadProduct();

    const saving = service.save({
      name: 'Basmati',
      unit: 'kg',
      amount: 5,
      categoryChoice: NONE,
    });
    const request = await vi.waitFor(() =>
      controller.expectOne(`/api/v1/products/${ID}`),
    );
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      name: 'Basmati',
      unit: 'kg',
      amount: 5,
    });
    request.flush({ ...product, name: 'Basmati' });
    await saving;
    controller.verify();
  });

  it('lets a member only set the category', async () => {
    admin.set(false);
    await loadProduct();

    const saving = service.save({
      name: 'Rice',
      unit: 'kg',
      categoryChoice: { categoryId: CATEGORY_ID, newName: null },
    });
    const assign = await vi.waitFor(() =>
      controller.expectOne('/api/v1/product-categories/assignments'),
    );
    expect(assign.request.body).toEqual({
      productIds: [ID],
      categoryId: CATEGORY_ID,
    });
    assign.flush(null);
    await saving;
    controller.verify();
  });

  it('deletes the loaded product', async () => {
    await loadProduct();

    const deleting = service.delete();
    const request = await vi.waitFor(() =>
      controller.expectOne(`/api/v1/products/${ID}`),
    );
    expect(request.request.method).toBe('DELETE');
    request.flush(null);

    expect(await deleting).toBe(true);
  });
});
