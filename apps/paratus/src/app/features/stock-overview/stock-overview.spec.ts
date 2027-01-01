import {ComponentFixture, TestBed} from '@angular/core/testing';
import {BATCHES, CATEGORIZED_BATCHES, FREEZER, GRAINS, LOCATIONS, PANTRY} from '../../../testing/fixtures';
import {buttonByText, choose, host, isDisabled, settle, typeInto,} from '../../../testing/dom';
import {provideViewTesting} from '../../../testing/providers';
import {StockOverview} from './stock-overview';
import {StockOverviewContainer} from './stock-overview-container';

function itemNames(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('ion-content ion-item h2')).map(
    (element) => element.textContent?.trim() ?? '',
  );
}

async function clickOption(
  fixture: ComponentFixture<StockOverview>,
  menu: string,
  index: number,
): Promise<void> {
  const root = host(fixture);
  root
    .querySelector<HTMLElement>(`#stock-${menu.replace('-menu', '')}-trigger`)
    ?.click();
  await settle(fixture);
  await new Promise((resolve) => setTimeout(resolve, 50));
  root
    .querySelectorAll<HTMLElement>(`ion-popover.${menu} ion-item`)
    [index].click();
}

describe('StockOverview', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  async function setup(batches = BATCHES, locationId: string | null = null) {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('categories', [GRAINS]);
    fixture.componentRef.setInput('batches', batches);
    fixture.componentRef.setInput('locations', LOCATIONS);
    fixture.componentRef.setInput('selectedLocationId', locationId);
    await settle(fixture);
    return fixture;
  }

  it('shows one entry per product with total quantity and status dot', async () => {
    const fixture = await setup();

    expect(itemNames(host(fixture))).toEqual(['Frozen Peas', 'Basmati Rice']);
    const rows = host(fixture).querySelectorAll('ion-content ion-item');
    expect(rows[0].querySelector('.quantity')?.textContent?.trim()).toBe(
      '3',
    );
    expect(rows[0].querySelector('.dot.expired')).not.toBeNull();
    expect(rows[1].querySelector('.quantity')?.textContent?.trim()).toBe(
      '3',
    );
    expect(rows[1].querySelector('.dot.expiring-soon')).not.toBeNull();
    expect(rows[0].querySelector('ion-thumbnail ion-icon')).not.toBeNull();
    expect(rows[0].querySelector('ion-thumbnail img')).toBeNull();
    expect(rows[1].querySelector('ion-thumbnail img')).not.toBeNull();
  });

  it('shows only products of the selected location', async () => {
    const fixture = await setup(BATCHES, FREEZER.id);

    expect(itemNames(host(fixture))).toEqual(['Frozen Peas']);
    const select = host(fixture).querySelector('ion-select');
    expect(select?.querySelectorAll('ion-select-option')).toHaveLength(
      LOCATIONS.length,
    );
  });

  it('emits the chosen location', async () => {
    const fixture = await setup(BATCHES, FREEZER.id);
    const selected = vi.fn();
    fixture.componentInstance.locationSelected.subscribe(selected);

    host(fixture)
      .querySelector('ion-select')
      ?.dispatchEvent(
        new CustomEvent('ionChange', { detail: { value: PANTRY.id } }),
      );

    expect(selected).toHaveBeenCalledWith(PANTRY.id);
  });

  it('shows no dot and a refill hint for products without stock', async () => {
    const fixture = await setup([BATCHES[3]]);

    expect(host(fixture).querySelector('.dot')).toBeNull();
    expect(host(fixture).textContent).toContain('Empty – refill');
  });

  it('offers sort and filter as icon buttons next to the search bar', async () => {
    const fixture = await setup();

    const row = host(fixture).querySelector('.search-row');
    expect(row?.querySelector('ion-searchbar')).not.toBeNull();
    expect(row?.querySelectorAll('ion-button ion-icon')).toHaveLength(3);
  });

  it('filters by expiry status via the dropdown', async () => {
    const fixture = await setup();

    await clickOption(fixture, 'filter-menu', 1);
    await settle(fixture);

    expect(itemNames(host(fixture))).toEqual(['Frozen Peas']);
  });

  it('searches by product name', async () => {
    const fixture = await setup();

    await typeInto(fixture, 'ion-searchbar', 'rice');

    expect(itemNames(host(fixture))).toEqual(['Basmati Rice']);
  });

  it('sorts by expiry date or name via the dropdown', async () => {
    const fixture = await setup();
    expect(itemNames(host(fixture))).toEqual(['Frozen Peas', 'Basmati Rice']);

    await clickOption(fixture, 'sort-menu', 1);
    await settle(fixture);

    expect(itemNames(host(fixture))).toEqual(['Basmati Rice', 'Frozen Peas']);
  });

  it('emits the selected product', async () => {
    const fixture = await setup([BATCHES[0]]);
    const selected = vi.fn();
    fixture.componentInstance.productSelected.subscribe(selected);

    host(fixture).querySelector<HTMLElement>('ion-content ion-item')?.click();

    expect(selected).toHaveBeenCalledWith(BATCHES[0].product.id);
  });

  it('opens the scan view in add or remove mode via the floating buttons', async () => {
    const fixture = await setup();
    const requested = vi.fn();
    fixture.componentInstance.scanRequested.subscribe(requested);

    const buttons = host(fixture).querySelectorAll<HTMLElement>(
      'ion-fab-list ion-fab-button',
    );
    buttons[0].click();
    buttons[1].click();

    expect(requested.mock.calls).toEqual([['add'], ['remove']]);
  });

  it('disables scanning and offers to create a location when there is none', async () => {
    const fixture = await setup([]);
    fixture.componentRef.setInput('locations', []);
    const created = vi.fn();
    fixture.componentInstance.createLocation.subscribe(created);
    await settle(fixture);

    expect(
      isDisabled(host(fixture).querySelector('ion-fab-button') as HTMLElement),
    ).toBe(true);
    buttonByText(host(fixture), 'Create storage location').click();
    expect(created).toHaveBeenCalled();
  });

  it('shows the empty state', async () => {
    const fixture = await setup([]);

    expect(host(fixture).textContent).toContain('Your stock is empty.');
  });

  it('lists category folders first, then the uncategorized products', async () => {
    const fixture = await setup(CATEGORIZED_BATCHES);

    expect(itemNames(host(fixture))).toEqual(['Grains', 'Frozen Peas']);
    const folder = host(fixture).querySelector('ion-item.folder');
    expect(folder?.textContent).toContain('1 product');
    expect(folder?.textContent).toContain('3 kg');
    expect(folder?.querySelector('.dot.expiring-soon')).not.toBeNull();
  });

  it('shows the pack count for a category of packs only', async () => {
    const batches = BATCHES.map((batch) => ({...batch, categoryId: GRAINS.id}));
    const fixture = await setup(batches.filter((b) => b.productId === BATCHES[2].productId));

    expect(host(fixture).querySelector('ion-item.folder')?.textContent).toContain(
      '3 Pack',
    );
  });

  it('shows no total when none can be calculated', async () => {
    const fixture = await setup([{...CATEGORIZED_BATCHES[0], quantity: 0}]);

    expect(host(fixture).querySelector('.folder-total')).toBeNull();
  });

  it('opens a folder and lists only its products on the sub page', async () => {
    const fixture = await setup(CATEGORIZED_BATCHES);
    const opened = vi.fn();
    fixture.componentInstance.folderSelected.subscribe(opened);
    host(fixture).querySelector<HTMLElement>('ion-item.folder')?.click();
    expect(opened).toHaveBeenCalledWith(GRAINS.id);

    fixture.componentRef.setInput('categoryId', GRAINS.id);
    await settle(fixture);

    expect(host(fixture).querySelector('ion-item.folder')).toBeNull();
    expect(itemNames(host(fixture))).toEqual(['Basmati Rice']);
    expect(host(fixture).querySelector('.category-title')?.textContent).toContain(
      'Grains',
    );
  });

  it('finds categorized products by name on the top level', async () => {
    const fixture = await setup(CATEGORIZED_BATCHES);

    await typeInto(fixture, 'ion-searchbar', 'rice');

    expect(itemNames(host(fixture))).toEqual(['Basmati Rice']);
  });

  it('moves the selected products into a category', async () => {
    const fixture = await setup(CATEGORIZED_BATCHES);
    const assigned = vi.fn();
    fixture.componentInstance.assignCategory.subscribe(assigned);

    host(fixture).querySelector<HTMLElement>('#stock-select-toggle')?.click();
    await settle(fixture);
    const rows = host(fixture).querySelectorAll<HTMLElement>('ion-content ion-item');
    rows[1].click();
    await settle(fixture);
    expect(host(fixture).textContent).toContain('1 selected');
    expect(isDisabled(buttonByText(host(fixture), 'Apply'))).toBe(true);

    await choose(fixture, 'app-category-picker ion-select', GRAINS.id);
    buttonByText(host(fixture), 'Apply').click();

    expect(assigned).toHaveBeenCalledWith({
      productIds: [BATCHES[2].productId],
      choice: {categoryId: GRAINS.id, newName: null},
    });
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockOverviewContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-overview')).not.toBeNull();
  });
});
