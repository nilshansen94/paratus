import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { SessionService } from './session-service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let session: SessionService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
  });

  it('adds the bearer token to API and auth requests only', () => {
    session.signIn('abc');
    http.get('/api/v1/members').subscribe();
    http.post('/api/auth/sign-out', {}).subscribe();
    http.get('https://other.example/data').subscribe();

    expect(
      controller
        .expectOne('/api/v1/members')
        .request.headers.get('Authorization'),
    ).toBe('Bearer abc');
    expect(
      controller
        .expectOne('/api/auth/sign-out')
        .request.headers.has('Authorization'),
    ).toBe(true);
    expect(
      controller
        .expectOne('https://other.example/data')
        .request.headers.has('Authorization'),
    ).toBe(false);
  });

  it('signs out and returns to the login when the token is rejected', () => {
    const navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    session.signIn('abc');
    http.get('/api/v1/members').subscribe({ error: () => undefined });

    controller
      .expectOne('/api/v1/members')
      .flush('nope', { status: 401, statusText: 'Unauthorized' });

    expect(session.signedIn()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
  });
});
