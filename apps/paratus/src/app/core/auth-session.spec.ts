import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting,} from '@angular/common/http/testing';
import {DOCUMENT} from '@angular/common';
import {TestBed} from '@angular/core/testing';
import {NativeSignIn} from './native-sign-in';
import {AuthSession} from './auth-session';
import {SessionService} from './session-service';
import {TokenStore} from './token-store';

const me = {
  id: '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e',
  displayName: 'Anna',
  householdId: null,
  role: null,
};

describe('AuthSession', () => {
  let auth: AuthSession;
  let controller: HttpTestingController;
  let session: SessionService;
  const store = { load: vi.fn(), save: vi.fn(), clear: vi.fn() };
  const native = {isNative: false, authenticate: vi.fn()};
  const location = { origin: 'http://localhost:4200', assign: vi.fn() };

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: TokenStore, useValue: store },
        {provide: NativeSignIn, useValue: native},
        { provide: DOCUMENT, useValue: { location } },
      ],
    });
    auth = TestBed.inject(AuthSession);
    controller = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
  });

  it('redirects to the Google consent URL', async () => {
    const started = auth.startGoogleSignIn();
    const request = controller.expectOne('/api/auth/sign-in/social');
    expect(request.request.body).toEqual({
      provider: 'google',
      callbackURL: 'http://localhost:4200/auth/callback',
      errorCallbackURL: 'http://localhost:4200/login',
    });
    request.flush({ url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1' });
    await started;

    expect(location.assign).toHaveBeenCalledWith(
      'https://accounts.google.com/o/oauth2/v2/auth?x=1',
    );
  });

  it('signs in natively through the system browser and a one-time token', async () => {
    native.isNative = true;
    native.authenticate.mockResolvedValue('ott');
    const done = auth.startGoogleSignIn();
    const request = controller.expectOne('/api/auth/sign-in/social');
    expect(request.request.body.callbackURL).toBe('/api/v1/auth/native-callback');
    request.flush({url: 'https://accounts.google.com/o/oauth2/v2/auth?x=1'});
    await vi.waitFor(() =>
      controller.expectOne('/api/v1/auth/native-token').flush({token: 't2'}),
    );
    await vi.waitFor(() => controller.expectOne('/api/v1/me').flush(me));

    expect(await done).toBe(true);
    expect(native.authenticate).toHaveBeenCalledWith(
      'https://accounts.google.com/o/oauth2/v2/auth?x=1',
    );
    expect(location.assign).not.toHaveBeenCalled();
    expect(store.save).toHaveBeenCalledWith('t2');
    native.isNative = false;
  });

  it('stores the token after the redirect and loads the profile', async () => {
    const done = auth.completeGoogleSignIn();
    controller.expectOne('/api/v1/auth/session-token').flush({ token: 't1' });
    await vi.waitFor(() => controller.expectOne('/api/v1/me').flush(me));
    await done;

    expect(session.signedIn()).toBe(true);
    expect(session.me()?.displayName).toBe('Anna');
    expect(store.save).toHaveBeenCalledWith('t1');
  });

  it('restores a stored token', async () => {
    store.load.mockResolvedValue('t1');
    const restored = auth.restore();
    await vi.waitFor(() => controller.expectOne('/api/v1/me').flush(me));
    await restored;

    expect(session.signedIn()).toBe(true);
  });

  it('discards a stored token the backend rejects', async () => {
    store.load.mockResolvedValue('stale');
    const restored = auth.restore();
    await vi.waitFor(() =>
      controller
        .expectOne('/api/v1/me')
        .flush('no', { status: 401, statusText: 'Unauthorized' }),
    );
    await restored;

    expect(session.signedIn()).toBe(false);
    expect(store.clear).toHaveBeenCalled();
  });

  it('does nothing without a stored token', async () => {
    store.load.mockResolvedValue(null);
    await auth.restore();

    expect(session.signedIn()).toBe(false);
  });

  it('signs out locally even if the server is unreachable', async () => {
    session.signIn('t1');
    const done = auth.signOut();
    controller
      .expectOne('/api/auth/sign-out')
      .flush('x', { status: 500, statusText: 'Error' });
    await done;

    expect(session.signedIn()).toBe(false);
    expect(store.clear).toHaveBeenCalled();
  });
});
