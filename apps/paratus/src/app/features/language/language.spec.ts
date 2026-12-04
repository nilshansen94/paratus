import { TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { host, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Language } from './language';
import { LanguageContainer } from './language-container';
import { LANGUAGE_KEY, LanguageService } from './language-service';

describe('Language', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('lists the languages and emits a changed selection', async () => {
    const fixture = TestBed.createComponent(Language);
    const selected = vi.fn();
    fixture.componentInstance.languageSelected.subscribe(selected);
    await settle(fixture);

    const group = host(fixture).querySelector('ion-radio-group');
    expect(
      Array.from(host(fixture).querySelectorAll('ion-radio')).map((radio) =>
        radio.textContent?.trim(),
      ),
    ).toEqual(['English', 'Deutsch']);

    group?.dispatchEvent(
      new CustomEvent('ionChange', { detail: { value: 'en' } }),
    );
    group?.dispatchEvent(
      new CustomEvent('ionChange', { detail: { value: 'de' } }),
    );

    expect(selected.mock.calls).toEqual([['de']]);
  });

  it('switches the app language from its container', async () => {
    const fixture = TestBed.createComponent(LanguageContainer);
    await settle(fixture);

    host(fixture)
      .querySelector('ion-radio-group')
      ?.dispatchEvent(
        new CustomEvent('ionChange', { detail: { value: 'de' } }),
      );
    await settle(fixture);

    expect(TestBed.inject(TranslateService).getCurrentLang()).toBe('de');
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('de');
  });
});

describe('LanguageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('uses the stored language first', async () => {
    localStorage.setItem(LANGUAGE_KEY, 'de');
    const service = TestBed.inject(LanguageService);

    await service.init();

    expect(service.language()).toBe('de');
  });

  it('falls back to the device language, then to English', async () => {
    vi.stubGlobal('navigator', { language: 'de-AT' });
    const german = TestBed.inject(LanguageService);
    await german.init();
    expect(german.language()).toBe('de');

    vi.stubGlobal('navigator', { language: 'fr-FR' });
    await german.init();
    expect(german.language()).toBe('en');
  });
});
