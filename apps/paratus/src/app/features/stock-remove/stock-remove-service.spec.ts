import { TestBed } from '@angular/core/testing';
import { StockBatchDetail } from '@paratus/shared';
import { StockApi } from '../../core/stock-api';
import { BATCHES, RICE } from '../../../testing/fixtures';
import { StockRemoveService } from './stock-remove-service';

const [first, second] = BATCHES.filter((batch) => batch.productId === RICE.id);

describe('StockRemoveService', () => {
  let current: StockBatchDetail[];
  const api = {
    getProduct: vi.fn(),
    listBatches: vi.fn(),
    updateBatch: vi.fn(),
    deleteBatch: vi.fn(),
  };

  async function setup(batches: StockBatchDetail[]) {
    current = batches;
    api.getProduct.mockResolvedValue(RICE);
    api.listBatches.mockImplementation(() => Promise.resolve(current));
    api.updateBatch.mockImplementation(
      (id: string, change: { quantity: number }) => {
        current = current.map((batch) =>
          batch.id === id ? { ...batch, quantity: change.quantity } : batch,
        );
        return Promise.resolve();
      },
    );
    api.deleteBatch.mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      providers: [{ provide: StockApi, useValue: api }],
    });
    const service = TestBed.inject(StockRemoveService);
    await service.load(RICE.id);
    return service;
  }

  beforeEach(() => vi.clearAllMocks());

  it('asks delete or keep when the only entry reaches 0', async () => {
    const service = await setup([{ ...first, quantity: 1 }]);

    await service.remove({ batchId: first.id, quantity: 1 });

    expect(service.zeroBatchId()).toBe(first.id);
    expect(api.deleteBatch).not.toHaveBeenCalled();
  });

  it('deletes the entry without asking when another entry holds stock', async () => {
    const service = await setup([{ ...first, quantity: 1 }, second]);

    await service.remove({ batchId: first.id, quantity: 1 });

    expect(api.deleteBatch).toHaveBeenCalledWith(first.id);
    expect(service.zeroBatchId()).toBeNull();
  });

  it('still asks when the other entries are at 0', async () => {
    const service = await setup([
      { ...first, quantity: 1 },
      { ...second, quantity: 0 },
    ]);

    await service.remove({ batchId: first.id, quantity: 1 });

    expect(service.zeroBatchId()).toBe(first.id);
    expect(api.deleteBatch).not.toHaveBeenCalled();
  });
});
