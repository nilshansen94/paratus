import {INestApplication} from '@nestjs/common';
import {serializeSignedCookie} from 'better-call';
import request from 'supertest';
import {API_PREFIX} from '../app/configure-app';
import {createTestApp, signUp, TEST_DATABASE_URL} from '../testing/test-app';

const SECRET = 'a-test-secret-with-at-least-32-characters!';
const ORIGIN = 'http://localhost:4200';

describe.skipIf(!TEST_DATABASE_URL)('Authentication', () => {
  let app: INestApplication;

  beforeAll(async () => {
    Object.assign(process.env, {
      BETTER_AUTH_SECRET: SECRET,
      BETTER_AUTH_URL: ORIGIN,
      AUTH_TRUSTED_ORIGINS: ORIGIN,
      GOOGLE_CLIENT_ID: 'client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'client-secret',
    });
    app = await createTestApp();
  });
  afterAll(async () => {
    await app?.close();
    for (const key of [
      'BETTER_AUTH_SECRET',
      'BETTER_AUTH_URL',
      'AUTH_TRUSTED_ORIGINS',
      'GOOGLE_CLIENT_ID',
      'GOOGLE_CLIENT_SECRET',
    ]) {
      delete process.env[key];
    }
  });

  const api = (path: string) => `/${API_PREFIX}${path}`;

  it('starts the Google redirect flow with the proxied callback URI', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/api/auth/sign-in/social')
      .set('Origin', ORIGIN)
      .send({ provider: 'google', callbackURL: `${ORIGIN}/auth/callback` })
      .expect(200);
    const url = new URL(body.url);
    expect(url.origin).toBe('https://accounts.google.com');
    expect(url.searchParams.get('redirect_uri')).toBe(
      `${ORIGIN}/api/auth/callback/google`,
    );
    expect(url.searchParams.get('client_id')).toBe(
      'client-id.apps.googleusercontent.com',
    );
  });

  it('rejects other sign-in methods', async () => {
    await request(app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('Origin', ORIGIN)
      .send({ email: 'a@example.com', password: 'password1234' })
      .expect(400);
  });

  it('rejects missing, malformed and unknown bearer tokens', async () => {
    const http = app.getHttpServer();
    await request(http).get(api('/me')).expect(401);
    await request(http)
      .get(api('/me'))
      .set('Authorization', 'Bearer')
      .expect(401);
    await request(http)
      .get(api('/me'))
      .set('Authorization', 'Bearer unknown')
      .expect(401);
  });

  it('does not accept the session cookie for API calls', async () => {
    const user = await signUp(app, 'Cookie user');
    const cookie = await serializeSignedCookie(
      'better-auth.session_token',
      user.token,
      SECRET,
    );
    await request(app.getHttpServer())
      .get(api('/me'))
      .set('Cookie', cookie)
      .expect(401);
  });

  it('exchanges the session cookie for a bearer token', async () => {
    const user = await signUp(app, 'Redirect user');
    const http = app.getHttpServer();
    await request(http).post(api('/auth/session-token')).expect(401);

    const cookie = await serializeSignedCookie(
      'better-auth.session_token',
      user.token,
      SECRET,
    );
    const { body } = await request(http)
      .post(api('/auth/session-token'))
      .set('Cookie', cookie)
      .expect(201);
    await request(http)
      .get(api('/me'))
      .set('Authorization', `Bearer ${body.token}`)
      .expect(200);
  });

  it('hands the session to the app through a single-use deep-link token', async () => {
    const user = await signUp(app, 'Native user');
    const http = app.getHttpServer();
    const cookie = await serializeSignedCookie(
      'better-auth.session_token',
      user.token,
      SECRET,
    );
    const redirect = await request(http)
    .get(api('/auth/native-callback'))
    .set('Cookie', cookie)
    .expect(302);
    const url = new URL(redirect.headers['location']);
    expect(`${url.protocol}//${url.host}${url.pathname}`).toBe(
      'com.paratus.app://auth/callback',
    );
    const token = url.searchParams.get('token');
    expect(token).toBeTruthy();

    const {body} = await request(http)
    .post(api('/auth/native-token'))
    .send({token})
    .expect(201);
    await request(http)
    .get(api('/me'))
    .set('Authorization', `Bearer ${body.token}`)
    .expect(200);
    await request(http)
    .post(api('/auth/native-token'))
    .send({token})
    .expect(401);
  });

  it('starts Google sign-in in the browser and sets the state cookie there', async () => {
    const res = await request(app.getHttpServer())
    .get(api('/auth/native-start'))
    .expect(302);
    expect(res.headers['location']).toContain('accounts.google.com');
    expect(res.headers['set-cookie'].join(';')).toContain('better-auth.state');
  });

  it('redirects the app with an error if Google sign-in failed', async () => {
    const http = app.getHttpServer();
    const noSession = await request(http)
    .get(api('/auth/native-callback'))
    .expect(302);
    expect(noSession.headers['location']).toContain('error=no_session');
    const failed = await request(http)
    .get(api('/auth/native-callback?error=access_denied'))
    .expect(302);
    expect(failed.headers['location']).toContain('error=access_denied');
  });

  it('invalidates the bearer token on sign-out', async () => {
    const user = await signUp(app, 'Leaving user');
    const http = app.getHttpServer();
    await request(http)
      .post('/api/auth/sign-out')
      .set('Origin', ORIGIN)
      .set('Authorization', `Bearer ${user.token}`)
      .send({})
      .expect(200);
    await user.api.get('/me').expect(401);
  });
});
