import { TestBed } from '@angular/core/testing';
import { provideViewTesting } from '../testing/providers';
import { App } from './app';

describe('App', () => {
  it('renders the Ionic app with an Ionic router outlet', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: provideViewTesting(),
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('ion-app')).not.toBeNull();
    expect(root.querySelector('ion-router-outlet')).not.toBeNull();
  });
});
