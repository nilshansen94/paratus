import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { Me } from '@paratus/shared';
import { guestGuard, householdGuard, householdSetupGuard } from './guards';
import { SessionService } from './session-service';

const USER_ID = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

function me(householdId: string | null): Me {
  return {
    id: USER_ID,
    displayName: 'Anna',
    householdId,
    role: householdId ? 'admin' : null,
  };
}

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
    session.signIn('token');
    session.setMe(me(null));
    expect(run(guestGuard)).toBe('/household-setup');
    session.setMe(me('3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f'));
    expect(run(guestGuard)).toBe('/stock');
  });

  it('sends signed-in users without household to the setup only', () => {
    expect(run(householdSetupGuard)).toBe('/login');
    session.signIn('token');
    session.setMe(me(null));
    expect(run(householdSetupGuard)).toBe(true);
    expect(run(householdGuard)).toBe('/household-setup');
  });

  it('unlocks all screens once a household exists', () => {
    expect(run(householdGuard)).toBe('/login');
    session.signIn('token');
    session.setMe(me('3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4f'));
    expect(run(householdGuard)).toBe(true);
    expect(run(householdSetupGuard)).toBe('/stock');
  });
});
