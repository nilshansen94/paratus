import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from './session-service';

/** Only signed-out users may see the login page. */
export const guestGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return true;
  }
  return router.createUrlTree([
    session.hasHousehold() ? '/stock' : '/household-setup',
  ]);
};

/** Signed-in users without a household may only see the household setup. */
export const householdSetupGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return router.createUrlTree(['/login']);
  }
  return session.hasHousehold() ? router.createUrlTree(['/stock']) : true;
};

/** All other screens require a signed-in user with a household. */
export const householdGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.signedIn()) {
    return router.createUrlTree(['/login']);
  }
  return session.hasHousehold()
    ? true
    : router.createUrlTree(['/household-setup']);
};
