import { Route } from '@angular/router';
import { guestGuard, householdGuard, householdSetupGuard } from './core/guards';

const settingsPage = (path: string, load: Route['loadComponent']): Route => ({
  path: `settings/${path}`,
  loadComponent: load,
});

export const appRoutes: Route[] = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/login/login-container').then((m) => m.LoginContainer),
  },
  {
    path: 'auth/callback',
    loadComponent: () =>
      import('./features/auth-callback/auth-callback-container').then(
        (m) => m.AuthCallbackContainer,
      ),
  },
  {
    path: 'household-setup',
    canActivate: [householdSetupGuard],
    loadComponent: () =>
      import('./features/household-setup/household-setup-container').then(
        (m) => m.HouseholdSetupContainer,
      ),
  },
  {
    path: '',
    canActivate: [householdGuard],
    loadComponent: () =>
      import('./features/shell/shell-container').then((m) => m.ShellContainer),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'stock' },
      {
        path: 'stock',
        loadComponent: () =>
          import('./features/stock-overview/stock-overview-container').then(
            (m) => m.StockOverviewContainer,
          ),
      },
      {
        path: 'stock/category/:categoryId',
        loadComponent: () =>
          import('./features/stock-overview/stock-overview-container').then(
            (m) => m.StockOverviewContainer,
          ),
      },
      {
        path: 'stock/:productId',
        loadComponent: () =>
          import('./features/product-detail/product-detail-container').then(
            (m) => m.ProductDetailContainer,
          ),
      },
      {
        path: 'stock/:productId/add',
        loadComponent: () =>
          import('./features/stock-add/stock-add-container').then(
            (m) => m.StockAddContainer,
          ),
      },
      {
        path: 'stock/:productId/remove',
        loadComponent: () =>
          import('./features/stock-remove/stock-remove-container').then(
            (m) => m.StockRemoveContainer,
          ),
      },
      {
        path: 'scan',
        loadComponent: () =>
          import('./features/scan/scan-container').then((m) => m.ScanContainer),
      },
      {
        path: 'product-form',
        loadComponent: () =>
          import('./features/product-form/product-form-container').then(
            (m) => m.ProductFormContainer,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/settings-container').then(
            (m) => m.SettingsContainer,
          ),
      },
      settingsPage('members', () =>
        import('./features/members/members-container').then(
          (m) => m.MembersContainer,
        ),
      ),
      settingsPage('profile', () =>
        import('./features/profile/profile-container').then(
          (m) => m.ProfileContainer,
        ),
      ),
      settingsPage('reminders', () =>
        import('./features/reminders/reminders-container').then(
          (m) => m.RemindersContainer,
        ),
      ),
      settingsPage('language', () =>
        import('./features/language/language-container').then(
          (m) => m.LanguageContainer,
        ),
      ),
      settingsPage('categories', () =>
        import('./features/product-categories/product-categories-container').then(
          (m) => m.ProductCategoriesContainer,
        ),
      ),
      settingsPage('storage-locations', () =>
        import('./features/storage-locations/storage-locations-container').then(
          (m) => m.StorageLocationsContainer,
        ),
      ),
    ],
  },
  { path: '**', redirectTo: '' },
];
