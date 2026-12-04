import { Provider } from '@angular/core';
import {
  provideTranslateLoader,
  provideTranslateService,
} from '@ngx-translate/core';
import { StaticTranslateLoader } from './static-translate-loader';

export const SUPPORTED_LANGUAGES = ['en', 'de'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export function provideI18n(lang: SupportedLanguage = 'en'): Provider[] {
  return [
    provideTranslateService({
      lang,
      fallbackLang: 'en',
      loader: provideTranslateLoader(StaticTranslateLoader),
    }),
  ];
}

export function isSupportedLanguage(
  value: unknown,
): value is SupportedLanguage {
  return SUPPORTED_LANGUAGES.some((language) => language === value);
}

/** Picks the supported language of a locale like `de-AT`; English if there is none. */
export function languageOfLocale(
  locale: string | undefined,
): SupportedLanguage {
  const code = locale?.slice(0, 2).toLowerCase();
  return isSupportedLanguage(code) ? code : 'en';
}
