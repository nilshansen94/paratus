import { inject, Service, signal } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { firstValueFrom } from 'rxjs';
import {
  isSupportedLanguage,
  languageOfLocale,
  SupportedLanguage,
} from '../../i18n/provide-i18n';

export const LANGUAGE_KEY = 'language';

/** UI language: chosen per device, defaulting to the device language (English if unsupported). */
@Service()
export class LanguageService {
  private readonly translate = inject(TranslateService);
  private readonly languageState = signal<SupportedLanguage>('en');

  readonly language = this.languageState.asReadonly();

  /** Applies the stored or detected language at app start. */
  async init(): Promise<void> {
    const stored = localStorage.getItem(LANGUAGE_KEY);
    await this.apply(
      isSupportedLanguage(stored)
        ? stored
        : languageOfLocale(navigator.language),
    );
  }

  async select(language: SupportedLanguage): Promise<void> {
    localStorage.setItem(LANGUAGE_KEY, language);
    await this.apply(language);
  }

  private async apply(language: SupportedLanguage): Promise<void> {
    await firstValueFrom(this.translate.use(language));
    document.documentElement.lang = language;
    this.languageState.set(language);
  }
}
