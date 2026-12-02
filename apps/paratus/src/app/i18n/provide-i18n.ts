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
