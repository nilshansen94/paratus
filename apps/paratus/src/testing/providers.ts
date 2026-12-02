import { EnvironmentProviders, Provider } from '@angular/core';
import { provideIonicAngular } from '@ionic/angular';
import { provideI18n } from '../app/i18n/provide-i18n';

/** Providers shared by component specs and stories. */
export function provideViewTesting(): (Provider | EnvironmentProviders)[] {
  return [provideIonicAngular(), provideI18n()];
}
