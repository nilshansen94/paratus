import { TestBed } from '@angular/core/testing';
import {
  buttonByText,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { HouseholdSetup } from './household-setup';
import { HouseholdSetupContainer } from './household-setup-container';

describe('HouseholdSetup', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('disables creating until a name is entered, then emits the trimmed name', async () => {
    const fixture = TestBed.createComponent(HouseholdSetup);
    const created = vi.fn();
    fixture.componentInstance.createHousehold.subscribe(created);
    await settle(fixture);

    expect(isDisabled(buttonByText(host(fixture), 'Create household'))).toBe(
      true,
    );

    await typeInto(fixture, 'ion-input', '  The Smiths ', 0);
    buttonByText(host(fixture), 'Create household').click();

    expect(created).toHaveBeenCalledWith('The Smiths');
  });

  it('emits the invite link when joining', async () => {
    const fixture = TestBed.createComponent(HouseholdSetup);
    const joined = vi.fn();
    fixture.componentInstance.joinHousehold.subscribe(joined);
    await settle(fixture);

    await typeInto(
      fixture,
      'ion-input',
      'https://paratus.example/invite/abc',
      1,
    );
    buttonByText(host(fixture), 'Join household').click();

    expect(joined).toHaveBeenCalledWith('https://paratus.example/invite/abc');
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(HouseholdSetupContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-household-setup')).not.toBeNull();
  });
});
