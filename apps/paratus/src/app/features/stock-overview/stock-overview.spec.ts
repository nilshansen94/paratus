import { TestBed } from '@angular/core/testing';
import { BATCHES } from '../../../testing/fixtures';
import { choose, host, settle, typeInto } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { StockOverview } from './stock-overview';
import { StockOverviewContainer } from './stock-overview-container';

function itemNames(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('ion-item h2')).map(
    (element) => element.textContent?.trim() ?? '',
  );
}

describe('StockOverview', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('groups batches by storage location', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('batches', BATCHES);
    await settle(fixture);

    const headers = Array.from(
      host(fixture).querySelectorAll('ion-list-header'),
    ).map((element) => element.textContent?.trim());
    expect(headers).toEqual(['Gefrierer', 'Keller', 'Vorratskammer']);
  });

  it('filters by expiry status', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('batches', BATCHES);
    await settle(fixture);

    await choose(fixture, 'ion-select', 'expired');

    expect(itemNames(host(fixture))).toEqual(['Frozen Peas']);
  });

  it('searches by product name', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('batches', BATCHES);
    await settle(fixture);

    await typeInto(fixture, 'ion-searchbar', 'rice');

    expect(itemNames(host(fixture))).toEqual(['Basmati Rice', 'Basmati Rice']);
  });

  it('sorts by expiry date or name within a group', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('batches', BATCHES);
    await settle(fixture);

    const dates = (): string[] =>
      Array.from(
        host(fixture).querySelectorAll('ion-list:first-of-type ion-item p'),
      )
        .map((element) => element.textContent ?? '')
        .filter((text) => /\d{4}-\d{2}-\d{2}/.test(text))
        .map((text) => /\d{4}-\d{2}-\d{2}/.exec(text)?.[0] ?? '');
    expect(dates()).toEqual(['2026-11-01', '2027-03-10']);

    await choose(fixture, 'ion-segment', 'name');
    expect(dates()).toHaveLength(2);
  });

  it('shows the refill hint for quantity 0', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    fixture.componentRef.setInput('batches', BATCHES);
    await settle(fixture);

    expect(host(fixture).textContent).toContain('Empty – refill');
  });

  it('emits the selected batch', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    const selected = vi.fn();
    fixture.componentInstance.batchSelected.subscribe(selected);
    fixture.componentRef.setInput('batches', [BATCHES[0]]);
    await settle(fixture);

    host(fixture).querySelector<HTMLElement>('ion-item')?.click();

    expect(selected).toHaveBeenCalledWith(BATCHES[0].id);
  });

  it('shows the empty state', async () => {
    const fixture = TestBed.createComponent(StockOverview);
    await settle(fixture);

    expect(host(fixture).textContent).toContain('Your stock is empty.');
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockOverviewContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-overview')).not.toBeNull();
  });
});
