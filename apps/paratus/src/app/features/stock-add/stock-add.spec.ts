import { TestBed } from '@angular/core/testing';
import { LOCATIONS, PANTRY, RICE } from '../../../testing/fixtures';
import {
  buttonByText,
  choose,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { StockAdd } from './stock-add';
import { StockAddContainer } from './stock-add-container';

describe('StockAdd', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  function setup(defaultLocationId: string | null = null) {
    const fixture = TestBed.createComponent(StockAdd);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('product', RICE);
    fixture.componentRef.setInput('locations', LOCATIONS);
    fixture.componentRef.setInput('defaultLocationId', defaultLocationId);
    return { fixture, saved };
  }

  it('preselects the last-used location and defaults quantity to 1', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    await settle(fixture);

    await typeInto(fixture, 'ion-input', '2027-05-31', 0);
    buttonByText(host(fixture), 'Add').click();

    expect(saved).toHaveBeenCalledWith({
      locationId: PANTRY.id,
      expiryDate: '2027-05-31',
      quantity: 1,
    });
  });

  it('requires a storage location', async () => {
    const { fixture, saved } = setup();
    await settle(fixture);

    await typeInto(fixture, 'ion-input', '2027-05-31', 0);
    buttonByText(host(fixture), 'Add').click();
    await settle(fixture);

    expect(saved).not.toHaveBeenCalled();
    expect(host(fixture).textContent).toContain(
      'Please choose a storage location.',
    );
  });

  it('rejects missing or invalid expiry dates', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    await settle(fixture);

    buttonByText(host(fixture), 'Add').click();
    await settle(fixture);
    expect(host(fixture).textContent).toContain('Please enter a valid date.');

    await typeInto(fixture, 'ion-input', '2027-02-30', 0);
    buttonByText(host(fixture), 'Add').click();
    expect(saved).not.toHaveBeenCalled();
  });

  it('accepts only whole-number quantities', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    await settle(fixture);
    await typeInto(fixture, 'ion-input', '2027-05-31', 0);

    await typeInto(fixture, 'ion-input', '1.5', 1);
    buttonByText(host(fixture), 'Add').click();
    expect(saved).not.toHaveBeenCalled();

    await typeInto(fixture, 'ion-input', '4', 1);
    await choose(fixture, 'ion-select', PANTRY.id);
    buttonByText(host(fixture), 'Add').click();
    expect(saved).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: 4 }),
    );
  });

  it('disables all fields while no product is selected', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    fixture.componentRef.setInput('product', null);
    await settle(fixture);

    const fields = host(fixture).querySelectorAll<HTMLElement>(
      'ion-select, ion-input',
    );
    expect(fields).toHaveLength(3);
    fields.forEach((field) => expect(isDisabled(field)).toBe(true));
    expect(isDisabled(buttonByText(host(fixture), 'Add'))).toBe(true);
    expect(saved).not.toHaveBeenCalled();
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockAddContainer);
    fixture.componentRef.setInput('productId', 'product-1');
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-add')).not.toBeNull();
  });
});
