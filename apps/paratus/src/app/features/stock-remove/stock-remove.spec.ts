import { TestBed } from '@angular/core/testing';
import { BATCHES, RICE } from '../../../testing/fixtures';
import {
  buttonByText,
  choose,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { StockRemove } from './stock-remove';
import { StockRemoveContainer } from './stock-remove-container';

const riceBatches = BATCHES.filter((batch) => batch.productId === RICE.id);

describe('StockRemove', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  function setup() {
    const fixture = TestBed.createComponent(StockRemove);
    const removed = vi.fn();
    fixture.componentInstance.remove.subscribe(removed);
    fixture.componentRef.setInput('product', RICE);
    fixture.componentRef.setInput('batches', riceBatches);
    return { fixture, removed };
  }

  it('keeps the remove button disabled until a batch is selected', async () => {
    const { fixture, removed } = setup();
    await settle(fixture);
    expect(isDisabled(buttonByText(host(fixture), 'Remove'))).toBe(true);

    buttonByText(host(fixture), 'Remove').click();
    expect(removed).not.toHaveBeenCalled();

    await choose(fixture, 'ion-radio-group', riceBatches[0].id);
    expect(isDisabled(buttonByText(host(fixture), 'Remove'))).toBe(false);
  });

  it('emits the chosen batch and amount', async () => {
    const { fixture, removed } = setup();
    await settle(fixture);

    await choose(fixture, 'ion-radio-group', riceBatches[0].id);
    buttonByText(host(fixture), 'Remove').click();

    expect(removed).toHaveBeenCalledWith({
      batchId: riceBatches[0].id,
      quantity: 1,
    });
  });

  it('rejects amounts above the available quantity', async () => {
    const { fixture, removed } = setup();
    await settle(fixture);

    await choose(fixture, 'ion-radio-group', riceBatches[0].id);
    await typeInto(fixture, 'ion-input', '3');
    buttonByText(host(fixture), 'Remove').click();

    expect(removed).not.toHaveBeenCalled();
  });

  it('asks whether to delete or keep an entry that reached 0', async () => {
    const { fixture } = setup();
    const deleted = vi.fn();
    const kept = vi.fn();
    fixture.componentInstance.deleteBatch.subscribe(deleted);
    fixture.componentInstance.keepBatch.subscribe(kept);
    fixture.componentRef.setInput('zeroBatchId', riceBatches[1].id);
    await settle(fixture);

    host(fixture)
      .querySelector('[role="alertdialog"] ion-icon[name="trash"]')
      ?.closest('ion-button')
      ?.click();
    buttonByText(host(fixture), 'Keep at 0').click();

    expect(deleted).toHaveBeenCalledWith(riceBatches[1].id);
    expect(kept).toHaveBeenCalledWith(riceBatches[1].id);
  });

  it('shows an empty state when the product is not in stock', async () => {
    const { fixture } = setup();
    fixture.componentRef.setInput('batches', []);
    await settle(fixture);

    expect(host(fixture).textContent).toContain(
      'This product is not in stock.',
    );
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockRemoveContainer);
    fixture.componentRef.setInput('productId', 'product-1');
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-remove')).not.toBeNull();
  });
});
