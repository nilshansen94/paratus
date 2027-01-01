import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { host, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Settings } from './settings';
import { SettingsContainer } from './settings-container';

describe('Settings', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('lists members, profile, reminders, storage locations, categories and language', async () => {
    const fixture = TestBed.createComponent(Settings);
    await settle(fixture);

    const labels = Array.from(host(fixture).querySelectorAll('ion-item')).map(
      (item) => item.textContent?.trim(),
    );
    expect(labels).toEqual([
      'Members',
      'Profile',
      'Expiry reminders',
      'Storage locations',
      'Categories',
      'Language',
    ]);
  });

  it('emits the selected entry', async () => {
    const fixture = TestBed.createComponent(Settings);
    const selected = vi.fn();
    fixture.componentInstance.entrySelected.subscribe(selected);
    await settle(fixture);

    host(fixture).querySelectorAll<HTMLElement>('ion-item')[3].click();

    expect(selected).toHaveBeenCalledWith('storage-locations');
  });

  it('navigates to the chosen settings page from its container', async () => {
    const fixture = TestBed.createComponent(SettingsContainer);
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    await settle(fixture);

    host(fixture).querySelectorAll<HTMLElement>('ion-item')[0].click();

    expect(navigate).toHaveBeenCalledWith(['/settings', 'members']);
  });
});
