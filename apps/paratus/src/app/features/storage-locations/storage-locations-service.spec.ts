import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StorageLocationsService } from './storage-locations-service';

const A = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';
const B = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f';

describe('StorageLocationsService', () => {
  let service: StorageLocationsService;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StorageLocationsService);
    controller = TestBed.inject(HttpTestingController);
  });

  it('deletes with the target location and reloads the list', async () => {
    const deleting = service.delete({ locationId: A, targetLocationId: B });
    const request = controller.expectOne((r) => r.method === 'DELETE');
    expect(request.request.urlWithParams).toBe(
      `/api/v1/storage-locations/${A}?targetLocationId=${B}`,
    );
    request.flush(null);
    await vi.waitFor(() => {
      controller
        .expectOne('/api/v1/storage-locations')
        .flush([{ id: B, name: 'Pantry' }]);
      controller.expectOne('/api/v1/stock-batches').flush([]);
    });
    await deleting;

    expect(service.locations()).toEqual([{ id: B, name: 'Pantry' }]);
    expect(service.error()).toBeNull();
  });

  it('exposes a conflict as translation key', async () => {
    const adding = service.add('Cellar');
    controller
      .expectOne('/api/v1/storage-locations')
      .flush('dup', { status: 409, statusText: 'Conflict' });
    await adding;

    expect(service.error()).toBe('errors.conflict');
  });
});
