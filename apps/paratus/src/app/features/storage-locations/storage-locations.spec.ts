import { TestBed } from '@angular/core/testing';
import {
  BATCHES,
  CELLAR,
  FREEZER,
  LOCATIONS,
  PANTRY,
} from '../../../testing/fixtures';
import {
  buttonByText,
  choose,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { StorageLocations } from './storage-locations';
import { StorageLocationsContainer } from './storage-locations-container';

describe('StorageLocations', () => {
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

  it('adds a trimmed location name', async () => {
    const fixture = setup();
    const added = vi.fn();
    fixture.componentInstance.addLocation.subscribe(added);
    await settle(fixture);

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
    expect(isDisabled(buttonByText(host(fixture), 'Delete location'))).toBe(
      true,
    );

    await choose(fixture, 'div[role="group"] ion-select', PANTRY.id);
    buttonByText(host(fixture), 'Delete location').click();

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
    buttonByText(host(fixture), 'Delete location').click();

    expect(deleted).toHaveBeenCalledWith({
      locationId: CELLAR.id,
      targetLocationId: null,
    });
  });

  it('moves a single batch to another location', async () => {
    const fixture = setup();
    const moved = vi.fn();
    fixture.componentInstance.moveBatch.subscribe(moved);
    await settle(fixture);

    await choose(fixture, 'ion-list:last-of-type ion-select', CELLAR.id, 0);

    expect(moved).toHaveBeenCalledWith({
      batchId: BATCHES[0].id,
      locationId: CELLAR.id,
    });
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(StorageLocationsContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-storage-locations')).not.toBeNull();
  });
});
