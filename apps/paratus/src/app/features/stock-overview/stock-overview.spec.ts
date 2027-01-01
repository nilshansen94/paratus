import {ComponentFixture, TestBed} from '@angular/core/testing';
import {BATCHES, FREEZER, LOCATIONS, PANTRY} from '../../../testing/fixtures';
import {buttonByText, host, isDisabled, settle, typeInto,} from '../../../testing/dom';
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
    expect(row?.querySelectorAll('ion-button ion-icon')).toHaveLength(2);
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

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockOverviewContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-overview')).not.toBeNull();
  });
});
