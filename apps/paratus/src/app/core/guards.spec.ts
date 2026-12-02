import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { guestGuard, householdGuard, householdSetupGuard } from './guards';
import { SessionService } from './session-service';

function run(guard: typeof guestGuard): boolean | string {
  const result = TestBed.runInInjectionContext(() =>
    guard({} as never, {} as never),
  );
  return result instanceof UrlTree
    ? TestBed.inject(Router).serializeUrl(result)
    : (result as boolean);
}

describe('route guards', () => {
  let session: SessionService;

  beforeEach(() => {
    session = TestBed.inject(SessionService);
  });

  it('only shows login when signed out', () => {
    expect(run(guestGuard)).toBe(true);
    session.signIn(null);
    expect(run(guestGuard)).toBe('/household-setup');
    session.joinHousehold('h1');
    expect(run(guestGuard)).toBe('/stock');
  });

  it('sends signed-in users without household to the setup only', () => {
    expect(run(householdSetupGuard)).toBe('/login');
    session.signIn(null);
    expect(run(householdSetupGuard)).toBe(true);
    expect(run(householdGuard)).toBe('/household-setup');
  });

  it('unlocks all screens once a household exists', () => {
    expect(run(householdGuard)).toBe('/login');
    session.signIn('h1');
    expect(run(householdGuard)).toBe(true);
    expect(run(householdSetupGuard)).toBe('/stock');
  });
});
