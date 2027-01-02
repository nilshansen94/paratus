import {TestBed} from '@angular/core/testing';
import {BATCHES, CELLAR, FREEZER, LOCATIONS, PANTRY,} from '../../../testing/fixtures';
import {buttonByText, host, isDisabled, settle, typeInto,} from '../../../testing/dom';
import {provideViewTesting} from '../../../testing/providers';
import {StorageLocations} from './storage-locations';
import {StorageLocationsContainer} from './storage-locations-container';

describe('StorageLocations', () => {
  // Presented popovers are moved out of the fixture into the document.
  afterEach(() =>
    document.querySelectorAll('ion-popover').forEach((el) => el.remove()),
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  function setup(batches = BATCHES) {
    const fixture = TestBed.createComponent(StorageLocations);
    fixture.componentRef.setInput('locations', LOCATIONS);
    fixture.componentRef.setInput('batches', batches);
    return fixture;
  }

  async function startDelete(
    fixture: ReturnType<typeof setup>,
    name: string,
  ): Promise<void> {
    const item = Array.from(host(fixture).querySelectorAll('ion-item')).find(
      (element) => element.textContent?.includes(name),
    );
    item?.querySelector<HTMLElement>('ion-button')?.click();
    await settle(fixture);
  }

  async function openForm(fixture: ReturnType<typeof setup>): Promise<void> {
    host(fixture).querySelector<HTMLElement>('ion-fab-button')?.click();
    await settle(fixture);
  }

  it('shows the form only after pressing the plus button', async () => {
    const fixture = setup();
    await settle(fixture);
    expect(host(fixture).querySelector('ion-input')).toBeNull();

    await openForm(fixture);
    expect(host(fixture).querySelector('ion-input')).not.toBeNull();

    buttonByText(host(fixture), 'Cancel').click();
    await settle(fixture);
    expect(host(fixture).querySelector('ion-input')).toBeNull();
  });

  it('disables the plus button while loading', async () => {
    const fixture = setup();
    fixture.componentRef.setInput('loading', true);
    await settle(fixture);

    expect(
      isDisabled(host(fixture).querySelector<HTMLElement>('ion-fab-button')!),
    ).toBe(true);
  });

  it('adds a trimmed location name', async () => {
    const fixture = setup();
    const added = vi.fn();
    fixture.componentInstance.addLocation.subscribe(added);
    await settle(fixture);
    await openForm(fixture);
    await typeInto(fixture, 'ion-input', ' Garage ');
    buttonByText(host(fixture), 'Add location').click();

    expect(added).toHaveBeenCalledWith('Garage');
  });

  it('requires a target when deleting a location that holds stock', async () => {
    const fixture = setup();
    const deleted = vi.fn();
    fixture.componentInstance.deleteLocation.subscribe(deleted);
    await settle(fixture);

    await startDelete(fixture, FREEZER.name);
    expect(isDisabled(buttonByText(document.body, 'Delete location'))).toBe(
      true,
    );

    document
      .querySelector('div[role="group"] ion-select')
      ?.dispatchEvent(
        new CustomEvent('ionChange', { detail: { value: PANTRY.id } }),
      );
    await settle(fixture);
    buttonByText(document.body, 'Delete location').click();

    expect(deleted).toHaveBeenCalledWith({
      locationId: FREEZER.id,
      targetLocationId: PANTRY.id,
    });
  });

  it('deletes an empty location without a target', async () => {
    const fixture = setup([]);
    const deleted = vi.fn();
    fixture.componentInstance.deleteLocation.subscribe(deleted);
    await settle(fixture);

    await startDelete(fixture, CELLAR.name);
    buttonByText(document.body, 'Delete location').click();

    expect(deleted).toHaveBeenCalledWith({
      locationId: CELLAR.id,
      targetLocationId: null,
    });
  });

  it('disables deleting the last remaining location', async () => {
    const fixture = setup();
    fixture.componentRef.setInput('locations', [PANTRY]);
    await settle(fixture);

    const button = host(fixture).querySelector<HTMLElement>(
      'ion-item ion-button',
    );
    expect(isDisabled(button as HTMLElement)).toBe(true);
  });

  it('does not offer moving single batches', async () => {
    const fixture = setup();
    await settle(fixture);

    expect(host(fixture).querySelector('ion-list-header')).toBeNull();
    expect(host(fixture).querySelectorAll('ion-select')).toHaveLength(0);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StorageLocationsContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-storage-locations')).not.toBeNull();
  });
});
