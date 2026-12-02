import { TestBed } from '@angular/core/testing';
import { buttonByText, host, isDisabled, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Profile } from './profile';
import { ProfileContainer } from './profile-container';

describe('Profile', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('requires confirmation before deleting the profile', async () => {
    const fixture = TestBed.createComponent(Profile);
    const deleted = vi.fn();
    fixture.componentInstance.deleteProfile.subscribe(deleted);
    fixture.componentRef.setInput('displayName', 'Anna');
    await settle(fixture);

    buttonByText(host(fixture), 'Delete profile').click();
    await settle(fixture);
    expect(deleted).not.toHaveBeenCalled();

    buttonByText(host(fixture), 'Yes, delete').click();
    expect(deleted).toHaveBeenCalledTimes(1);
  });

  it('blocks deletion for the last admin while others remain', async () => {
    const fixture = TestBed.createComponent(Profile);
    fixture.componentRef.setInput('displayName', 'Anna');
    fixture.componentRef.setInput('deletionBlocked', true);
    await settle(fixture);

    const deleteButtons = Array.from(
      host(fixture).querySelectorAll<HTMLElement>('ion-button'),
    ).filter((button) => button.textContent?.trim() === 'Delete profile');
    expect(isDisabled(deleteButtons[0])).toBe(true);
  });

  it('warns that the household is deleted with the last member', async () => {
    const fixture = TestBed.createComponent(Profile);
    fixture.componentRef.setInput('displayName', 'Anna');
    fixture.componentRef.setInput('householdWillBeDeleted', true);
    await settle(fixture);

    buttonByText(host(fixture), 'Delete profile').click();
    await settle(fixture);

    expect(host(fixture).textContent).toContain('also deletes the household');
  });

  it('emits signOut', async () => {
    const fixture = TestBed.createComponent(Profile);
    const signedOut = vi.fn();
    fixture.componentInstance.signOut.subscribe(signedOut);
    fixture.componentRef.setInput('displayName', 'Anna');
    await settle(fixture);

    buttonByText(host(fixture), 'Sign out').click();

    expect(signedOut).toHaveBeenCalledTimes(1);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(ProfileContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-profile')).not.toBeNull();
  });
});
