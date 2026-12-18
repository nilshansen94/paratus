import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners,} from '@angular/core';
import {provideRouter, withComponentInputBinding} from '@angular/router';
import {provideIonicAngular} from '@ionic/angular';
import {appRoutes} from './app.routes';
import {AuthSession} from './core/auth-session';
import {ReminderReconciler} from './core/reminder-reconciler';
import {authInterceptor} from './core/auth.interceptor';
import {baseUrlInterceptor} from './core/base-url.interceptor';
import {LanguageService} from './features/language/language-service';
import {provideI18n} from './i18n/provide-i18n';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([authInterceptor, baseUrlInterceptor])),
    provideIonicAngular(),
    provideI18n(),
    provideAppInitializer(() => inject(LanguageService).init()),
    provideAppInitializer(() => inject(AuthSession).restore()),
    provideAppInitializer(() => void inject(ReminderReconciler)),
  ],
};
