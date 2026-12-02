import { TestBed } from '@angular/core/testing';
import { host, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { ShellContainer } from './shell-container';

describe('ShellContainer', () => {
  it('offers stock overview and settings in the bottom tab bar', async () => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
    const fixture = TestBed.createComponent(ShellContainer);
    await settle(fixture);

    const buttons = Array.from(
      host(fixture).querySelectorAll('ion-tabs ion-tab-button'),
    );
    expect(buttons.map((b) => b.getAttribute('tab'))).toEqual([
      'stock',
      'settings',
    ]);
    expect(buttons.map((b) => b.textContent?.trim())).toEqual([
      'Stock',
      'Settings',
    ]);
  });
});
