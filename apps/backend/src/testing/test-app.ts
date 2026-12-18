import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../app/app.module';
import { API_PREFIX, configureApp } from '../app/configure-app';

/** Integration tests need a throwaway PostgreSQL database, e.g. `postgres://user:pw@host:5432/paratus_test`. */
export const TEST_DATABASE_URL = process.env['DATABASE_URL_TEST'];

export async function createTestApp(): Promise<INestApplication> {
  const client = new Client({ connectionString: TEST_DATABASE_URL });
  await client.connect();
  await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await client.end();

  process.env['DATABASE_URL'] = TEST_DATABASE_URL;
  process.env['AUTH_DEV_MODE'] = 'true';
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}

export interface TestUser {
  token: string;
  /** Sends a request authenticated as this user. */
  api: {
    get(path: string): request.Test;
    post(path: string): request.Test;
    patch(path: string): request.Test;
    put(path: string): request.Test;
    delete(path: string): request.Test;
  };
  id: string;
}

export async function signUp(
  app: INestApplication,
  displayName: string,
): Promise<TestUser> {
  const http = app.getHttpServer();
  const { body } = await request(http)
    .post(`/${API_PREFIX}/dev/sessions`)
    .send({ displayName })
    .expect(201);
  const auth = (req: request.Test) =>
    req.set('Authorization', `Bearer ${body.token}`);
  const url = (path: string) => `/${API_PREFIX}${path}`;
  const me = await auth(request(http).get(url('/me'))).expect(200);
  return {
    token: body.token,
    id: me.body.id,
    api: {
      get: (path) => auth(request(http).get(url(path))),
      post: (path) => auth(request(http).post(url(path))),
      patch: (path) => auth(request(http).patch(url(path))),
      put: (path) => auth(request(http).put(url(path))),
      delete: (path) => auth(request(http).delete(url(path))),
    },
  };
}

/** Creates a user that is admin of a fresh household with the locations Pantry and Freezer. */
export async function signUpWithHousehold(
  app: INestApplication,
  name: string,
): Promise<TestUser> {
  const user = await signUp(app, name);
  await user.api
    .post('/households')
    .send({ name: `${name}'s home` })
    .expect(201);
  for (const locationName of ['Pantry', 'Freezer']) {
    await user.api
      .post('/storage-locations')
      .send({ name: locationName })
      .expect(201);
  }
  return user;
}
