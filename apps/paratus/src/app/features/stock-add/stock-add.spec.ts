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

async function pickDate(
  fixture: ReturnType<typeof TestBed.createComponent>,
  value: string,
): Promise<void> {
  host(fixture)
    .querySelector('ion-datetime')
    ?.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
  await settle(fixture);
}

describe('StockAdd', () => {
  afterEach(() => vi.unstubAllGlobals());

  beforeEach(() => {
    // ion-datetime observes its visibility; jsdom has no IntersectionObserver.
    vi.stubGlobal(
      'IntersectionObserver',
      vi.fn(function () {
        return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
      }),
    );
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

    await pickDate(fixture, '2027-05-31');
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

    await pickDate(fixture, '2027-05-31');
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

    await pickDate(fixture, '2027-02-30');
    buttonByText(host(fixture), 'Add').click();
    expect(saved).not.toHaveBeenCalled();
  });

  it('accepts only whole-number quantities', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    await settle(fixture);
    await pickDate(fixture, '2027-05-31');

    await typeInto(fixture, 'ion-input', '1.5');
    buttonByText(host(fixture), 'Add').click();
    expect(saved).not.toHaveBeenCalled();

    await typeInto(fixture, 'ion-input', '4');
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
      'ion-select, ion-datetime, ion-input',
    );
    expect(fields).toHaveLength(3);
    fields.forEach((field) => expect(isDisabled(field)).toBe(true));
    expect(isDisabled(buttonByText(host(fixture), 'Add'))).toBe(true);
    expect(saved).not.toHaveBeenCalled();
  });

  it('shows the calendar inline instead of a popover', async () => {
    const { fixture } = setup(PANTRY.id);
    await settle(fixture);

    const calendar = host(fixture).querySelector('ion-datetime');
    expect(calendar?.getAttribute('presentation')).toBe('date');
    expect(host(fixture).querySelector('ion-popover, ion-modal')).toBeNull();
  });

  it('counts the quantity with the plus and minus buttons', async () => {
    const { fixture, saved } = setup(PANTRY.id);
    await settle(fixture);
    await pickDate(fixture, '2027-05-31');

    host(fixture)
      .querySelector('app-quantity-input ion-icon[name="add"]')
      ?.closest('ion-button')
      ?.click();
    await settle(fixture);
    buttonByText(host(fixture), 'Add').click();

    expect(saved).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: 2 }),
    );
  });

  it('shows an empty form when the cached page is entered again', async () => {
    const fixture = TestBed.createComponent(StockAddContainer);
    fixture.componentRef.setInput('productId', 'product-1');
    await settle(fixture);
    fixture.componentInstance.ionViewWillEnter();
    await settle(fixture);
    await pickDate(fixture, '2027-05-31');
    const first = host(fixture).querySelector('app-stock-add');

    fixture.componentInstance.ionViewWillEnter();
    await settle(fixture);

    const second = host(fixture).querySelector('app-stock-add');
    expect(second).not.toBe(first);
    expect(second?.querySelector('ion-datetime')?.value).toBeFalsy();
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StockAddContainer);
    fixture.componentRef.setInput('productId', 'product-1');
    await settle(fixture);

    expect(host(fixture).querySelector('app-stock-add')).not.toBeNull();
  });
});
