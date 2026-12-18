import { By } from '@angular/platform-browser';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { StockApi } from '../../core/stock-api';
import { BATCHES, CELLAR, LOCATIONS, RICE } from '../../../testing/fixtures';
import { choose, host, isDisabled, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { ProductDetail } from './product-detail';
import { ProductDetailContainer } from './product-detail-container';

const RICE_BATCHES = BATCHES.filter((batch) => batch.productId === RICE.id);

function stepperButton(
  root: HTMLElement,
  row: number,
  label: 'Remove one' | 'Add one',
): HTMLElement {
  const button = root
    .querySelectorAll('ion-item.batch')
    [row].querySelector<HTMLElement>(`ion-button[aria-label="${label}"]`);
  if (!button) throw new Error(`No ${label} button`);
  return button;
}

describe('ProductDetail', () => {
  // Presented popovers are moved out of the fixture into the document.
  afterEach(() =>
    document.querySelectorAll('ion-popover').forEach((el) => el.remove()),
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  async function setup(batches = RICE_BATCHES) {
    const fixture = TestBed.createComponent(ProductDetail);
    fixture.componentRef.setInput('product', RICE);
    fixture.componentRef.setInput('batches', batches);
    fixture.componentRef.setInput('locations', LOCATIONS);
    await settle(fixture);
    return fixture;
  }

  it('shows the product and its Open Food Facts details', async () => {
    const fixture = await setup();
    const text = host(fixture).textContent;

    expect(text).toContain('Basmati Rice');
    expect(text).toContain('Golden Fields');
    expect(text).toContain('Basmati rice');
    expect(text).toContain('A');
  });

  it('lists batches sorted by expiry date with their locations', async () => {
    const fixture = await setup();

    const rows = host(fixture).querySelectorAll('ion-item.batch');
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector('ion-select')?.label).toBe('2026-12-20');
    expect(rows[0].querySelector('.dot.expiring-soon')).not.toBeNull();
    expect(rows[1].querySelector('.dot.long-lasting')).not.toBeNull();
  });

  it('adds and removes items without scanning', async () => {
    const fixture = await setup([{ ...RICE_BATCHES[0], quantity: 2 }]);
    const changed = vi.fn();
    fixture.componentInstance.changeQuantity.subscribe(changed);

    stepperButton(host(fixture), 0, 'Add one').click();
    stepperButton(host(fixture), 0, 'Remove one').click();

    expect(changed.mock.calls).toEqual([
      [{ batchId: RICE_BATCHES[0].id, quantity: 3 }],
      [{ batchId: RICE_BATCHES[0].id, quantity: 1 }],
    ]);
  });

  it('asks whether to delete or keep an entry when the last unit is removed', async () => {
    const fixture = await setup([{ ...RICE_BATCHES[0], quantity: 1 }]);
    const changed = vi.fn();
    const deleted = vi.fn();
    fixture.componentInstance.changeQuantity.subscribe(changed);
    fixture.componentInstance.deleteBatch.subscribe(deleted);

    stepperButton(host(fixture), 0, 'Remove one').click();
    await settle(fixture);
    expect(changed).not.toHaveBeenCalled();
    expect(document.querySelector('[role="alertdialog"]')).not.toBeNull();

    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('[role="alertdialog"] ion-button'),
    );
    buttons.find((b) => b.textContent?.includes('Keep at 0'))?.click();

    expect(changed).toHaveBeenCalledWith({
      batchId: RICE_BATCHES[0].id,
      quantity: 0,
    });
    expect(deleted).not.toHaveBeenCalled();
  });

  it('deletes the entry on request', async () => {
    const fixture = await setup([{ ...RICE_BATCHES[0], quantity: 1 }]);
    const deleted = vi.fn();
    fixture.componentInstance.deleteBatch.subscribe(deleted);

    stepperButton(host(fixture), 0, 'Remove one').click();
    await settle(fixture);
    document
      .querySelector<HTMLElement>('[role="alertdialog"] ion-icon[name="trash"]')
      ?.closest('ion-button')
      ?.click();

    expect(deleted).toHaveBeenCalledWith(RICE_BATCHES[0].id);
  });

  it('deletes the entry without asking when other entries still hold stock', async () => {
    const fixture = await setup([
      { ...RICE_BATCHES[0], quantity: 1 },
      RICE_BATCHES[1],
    ]);
    const deleted = vi.fn();
    fixture.componentInstance.deleteBatch.subscribe(deleted);

    stepperButton(host(fixture), 1, 'Remove one').click();
    await settle(fixture);

    expect(deleted).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[role="alertdialog"]')).toBeNull();
  });

  it('shows the product image', async () => {
    const fixture = await setup();

    const image = host(fixture).querySelector<HTMLImageElement>('img.image');
    expect(image?.getAttribute('src')).toBe(RICE.imageUrl);
    expect(image?.alt).toBe('Basmati Rice');
  });

  it('cannot remove from an empty entry', async () => {
    const fixture = await setup([{ ...RICE_BATCHES[0], quantity: 0 }]);

    expect(isDisabled(stepperButton(host(fixture), 0, 'Remove one'))).toBe(
      true,
    );
  });

  it('moves a batch to another location', async () => {
    const fixture = await setup();
    const moved = vi.fn();
    fixture.componentInstance.moveBatch.subscribe(moved);

    await choose(fixture, 'ion-item.batch ion-select', LOCATIONS[0].id, 0);

    expect(moved).toHaveBeenCalledWith({
      batchId: RICE_BATCHES[1].id,
      locationId: LOCATIONS[0].id,
    });
    expect(CELLAR.id).toBe(RICE_BATCHES[1].locationId);
  });

  it('emits addStock and back', async () => {
    const fixture = await setup();
    const add = vi.fn();
    const back = vi.fn();
    fixture.componentInstance.addStock.subscribe(add);
    fixture.componentInstance.back.subscribe(back);

    host(fixture).querySelector<HTMLElement>('ion-footer ion-button')?.click();
    host(fixture)
      .querySelector<HTMLElement>('app-page-header ion-button')
      ?.click();

    expect(add).toHaveBeenCalledTimes(1);
    expect(back).toHaveBeenCalledTimes(1);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(ProductDetailContainer);
    fixture.componentRef.setInput('productId', 'product-1');
    await settle(fixture);

    expect(host(fixture).querySelector('app-product-detail')).not.toBeNull();
  });

  describe('container', () => {
    const api = {
      getProduct: vi.fn(),
      listBatches: vi.fn(),
      listLocations: vi.fn(),
      deleteBatch: vi.fn(),
    };

    async function setupContainer(batches: unknown[][]) {
      vi.clearAllMocks();
      api.getProduct.mockResolvedValue(RICE);
      api.listLocations.mockResolvedValue(LOCATIONS);
      api.deleteBatch.mockResolvedValue(undefined);
      batches.forEach((list) => api.listBatches.mockResolvedValueOnce(list));
      TestBed.overrideProvider(StockApi, { useValue: api });
      const fixture = TestBed.createComponent(ProductDetailContainer);
      fixture.componentRef.setInput('productId', RICE.id);
      const navigate = vi
        .spyOn(TestBed.inject(Router), 'navigate')
        .mockResolvedValue(true);
      await settle(fixture);
      return { fixture, navigate };
    }

    it('reloads when the cached page is entered again', async () => {
      const { fixture } = await setupContainer([RICE_BATCHES, RICE_BATCHES]);
      expect(api.listBatches).toHaveBeenCalledTimes(1);

      fixture.componentInstance.ionViewWillEnter();
      expect(api.listBatches).toHaveBeenCalledTimes(1);
      fixture.componentInstance.ionViewWillEnter();
      expect(api.listBatches).toHaveBeenCalledTimes(2);
    });

    it('goes back to the overview after the last entry is deleted', async () => {
      const { fixture, navigate } = await setupContainer([
        [RICE_BATCHES[0]],
        [],
      ]);

      fixture.debugElement
        .query(By.directive(ProductDetail))
        .componentInstance.deleteBatch.emit(RICE_BATCHES[0].id);

      await vi.waitFor(() => expect(navigate).toHaveBeenCalledWith(['/stock']));
    });

    it('stays on the page while other entries remain', async () => {
      const { fixture, navigate } = await setupContainer([
        RICE_BATCHES,
        [RICE_BATCHES[1]],
      ]);

      fixture.debugElement
        .query(By.directive(ProductDetail))
        .componentInstance.deleteBatch.emit(RICE_BATCHES[0].id);
      await vi.waitFor(() => expect(api.deleteBatch).toHaveBeenCalled());
      await settle(fixture);

      expect(api.listBatches).toHaveBeenCalledTimes(2);
      expect(navigate).not.toHaveBeenCalled();
    });
  });
});
