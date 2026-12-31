import {HttpClient, provideHttpClient, withInterceptors,} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting,} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {environment} from '../../environments/environment';
import {baseUrlInterceptor} from './base-url.interceptor';

describe('baseUrlInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([baseUrlInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    environment.apiBaseUrl = '';
  });

  it('prefixes the backend URL and sets the Origin header', () => {
    environment.apiBaseUrl = 'https://api.example';
    http.post('/api/auth/sign-in/social', {}).subscribe();

    const request = controller.expectOne(
      'https://api.example/api/auth/sign-in/social',
    ).request;
    expect(request.headers.get('Origin')).toBe(window.location.origin);
    expect(request.headers.get('X-Paratus-Origin')).toBe(window.location.origin);
  });

  it('leaves requests untouched without a base URL', () => {
    http.get('/api/v1/me').subscribe();

    const request = controller.expectOne('/api/v1/me').request;
    expect(request.headers.has('Origin')).toBe(false);
  });
});
