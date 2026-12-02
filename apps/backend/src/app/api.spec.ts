import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import {
  createTestApp,
  signUp,
  signUpWithHousehold,
  TEST_DATABASE_URL,
  TestUser,
} from '../testing/test-app';

const EXPIRY = '2027-05-01';

describe.skipIf(!TEST_DATABASE_URL)('API v1', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await app?.close();
  });

  async function joinAs(admin: TestUser, name: string): Promise<TestUser> {
    const invite = await admin.api.post('/invites').expect(200);
    const user = await signUp(app, name);
    await user.api.post(`/invites/${invite.body.token}/accept`).expect(200);
    return user;
  }

  const createProduct = async (user: TestUser, body: object = {}) =>
    (
      await user.api
        .post('/products')
        .send({ name: 'Rice', unit: 'kg', ...body })
        .expect(201)
    ).body;

  describe('authentication', () => {
    it('rejects missing or unknown tokens and users without household', async () => {
      await request(app.getHttpServer()).get('/api/v1/members').expect(401);
      await request(app.getHttpServer())
        .get('/api/v1/members')
        .set('Authorization', 'Bearer nope')
        .expect(401);
      const user = await signUp(app, 'Lonely');
      await user.api.get('/members').expect(403);
      const me = await user.api.get('/me').expect(200);
      expect(me.body).toMatchObject({ householdId: null, role: null });
    });

    it('reports health without authentication', async () => {
      await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    });
  });

  describe('households', () => {
    it('creates a household with default locations and an admin', async () => {
      const user = await signUpWithHousehold(app, 'Anna');
      const me = await user.api.get('/me').expect(200);
      expect(me.body.role).toBe('admin');
      const locations = await user.api.get('/storage-locations').expect(200);
      expect(locations.body.map((l: { name: string }) => l.name)).toEqual([
        'Freezer',
        'Pantry',
      ]);
    });

    it('allows only one household per user and validates the name', async () => {
      const user = await signUpWithHousehold(app, 'Ben');
      await user.api.post('/households').send({ name: 'Second' }).expect(409);
      const other = await signUp(app, 'Cleo');
      await other.api.post('/households').send({ name: ' ' }).expect(400);
    });

    it('deletes the household only when the admin is alone', async () => {
      const admin = await signUpWithHousehold(app, 'Dora');
      const member = await joinAs(admin, 'Emil');
      await member.api.delete('/households/current').expect(403);
      await admin.api.delete('/households/current').expect(409);
      await member.api.post('/members/leave').expect(204);
      await admin.api.delete('/households/current').expect(204);
      const me = await admin.api.get('/me').expect(200);
      expect(me.body.householdId).toBeNull();
    });
  });

  describe('invites and members', () => {
    it('reuses a valid invite for several users and restricts creation to admins', async () => {
      const admin = await signUpWithHousehold(app, 'Fred');
      const first = await admin.api.post('/invites').expect(200);
      const second = await admin.api.post('/invites').expect(200);
      expect(second.body.token).toBe(first.body.token);

      const a = await signUp(app, 'Gina');
      const b = await signUp(app, 'Hugo');
      await a.api.post(`/invites/${first.body.token}/accept`).expect(200);
      await b.api.post(`/invites/${first.body.token}/accept`).expect(200);
      await a.api.post('/invites').expect(403);

      const members = await admin.api.get('/members').expect(200);
      expect(members.body).toHaveLength(3);
      expect(
        members.body.filter((m: { role: string }) => m.role === 'admin'),
      ).toHaveLength(1);
    });

    it('rejects unknown, expired and second joins', async () => {
      const admin = await signUpWithHousehold(app, 'Iris');
      const { body } = await admin.api.post('/invites').expect(200);
      const user = await signUp(app, 'Jan');
      await user.api.post('/invites/unknown/accept').expect(404);

      await app
        .get(DataSource)
        .query(
          `UPDATE invites SET valid_until = '2000-01-01' WHERE token = $1`,
          [body.token],
        );
      await user.api.post(`/invites/${body.token}/accept`).expect(410);
      const fresh = await admin.api.post('/invites').expect(200);
      expect(fresh.body.token).not.toBe(body.token);

      await user.api.post(`/invites/${fresh.body.token}/accept`).expect(200);
      await user.api.post(`/invites/${fresh.body.token}/accept`).expect(409);
    });

    it('lets only admins remove members and never the last admin', async () => {
      const admin = await signUpWithHousehold(app, 'Kim');
      const member = await joinAs(admin, 'Leo');
      const other = await joinAs(admin, 'Mia');
      await member.api.delete(`/members/${other.id}`).expect(403);
      await admin.api.delete(`/members/${admin.id}`).expect(400);
      await admin.api.delete(`/members/${other.id}`).expect(204);
      expect((await other.api.get('/me')).body.householdId).toBeNull();
      await admin.api
        .patch(`/members/${admin.id}`)
        .send({ role: 'member' })
        .expect(409);
    });

    it('applies the last-admin rule when leaving', async () => {
      const admin = await signUpWithHousehold(app, 'Nina');
      const member = await joinAs(admin, 'Otto');
      await admin.api.post('/members/leave').expect(409);

      await admin.api
        .patch(`/members/${member.id}`)
        .send({ role: 'admin' })
        .expect(204);
      await admin.api.post('/members/leave').expect(204);
      expect((await member.api.get('/me')).body.role).toBe('admin');

      // Last member leaving deletes the household together with its data.
      await member.api.post('/members/leave').expect(204);
      expect((await member.api.get('/me')).body.householdId).toBeNull();
    });
  });

  describe('storage locations', () => {
    it('lets admins add, rename and reject duplicate names', async () => {
      const admin = await signUpWithHousehold(app, 'Pia');
      const member = await joinAs(admin, 'Quin');
      await member.api
        .post('/storage-locations')
        .send({ name: 'Cellar' })
        .expect(403);
      const created = await admin.api
        .post('/storage-locations')
        .send({ name: 'Cellar' })
        .expect(201);
      await admin.api
        .post('/storage-locations')
        .send({ name: 'cellar' })
        .expect(409);
      const renamed = await admin.api
        .patch(`/storage-locations/${created.body.id}`)
        .send({ name: 'Basement' })
        .expect(200);
      expect(renamed.body.name).toBe('Basement');
    });

    it('moves and merges stock when deleting a location', async () => {
      const admin = await signUpWithHousehold(app, 'Rob');
      const [freezer, pantry] = (await admin.api.get('/storage-locations'))
        .body;
      const product = await createProduct(admin);
      const add = (locationId: string, expiryDate: string, quantity: number) =>
        admin.api
          .post('/stock-batches')
          .send({ productId: product.id, locationId, expiryDate, quantity })
          .expect(201);
      await add(freezer.id, EXPIRY, 2);
      await add(freezer.id, '2027-06-01', 1);
      await add(pantry.id, EXPIRY, 3);

      await admin.api.delete(`/storage-locations/${freezer.id}`).expect(409);
      await admin.api
        .delete(`/storage-locations/${freezer.id}`)
        .query({ targetLocationId: freezer.id })
        .expect(409);
      await admin.api
        .delete(`/storage-locations/${freezer.id}`)
        .query({ targetLocationId: pantry.id })
        .expect(204);

      const batches = (await admin.api.get('/stock-batches')).body;
      expect(
        batches.map(
          (b: { expiryDate: string; quantity: number; locationId: string }) => [
            b.expiryDate,
            b.quantity,
            b.locationId,
          ],
        ),
      ).toEqual([
        [EXPIRY, 5, pantry.id],
        ['2027-06-01', 1, pantry.id],
      ]);
      await admin.api.delete(`/storage-locations/${pantry.id}`).expect(409);
    });

    it('does not expose locations of other households', async () => {
      const a = await signUpWithHousehold(app, 'Sven');
      const b = await signUpWithHousehold(app, 'Tina');
      const [location] = (await a.api.get('/storage-locations')).body;
      await b.api.delete(`/storage-locations/${location.id}`).expect(404);
      await b.api
        .patch(`/storage-locations/${location.id}`)
        .send({ name: 'x' })
        .expect(404);
    });
  });

  describe('products', () => {
    it('creates global products by default and private ones on request', async () => {
      const a = await signUpWithHousehold(app, 'Uma');
      const b = await signUpWithHousehold(app, 'Vic');
      const global = await createProduct(a, { name: 'Pasta', barcode: '123' });
      const priv = await createProduct(a, {
        name: 'Secret',
        scope: 'household',
      });
      expect(global).toMatchObject({
        scope: 'global',
        source: 'manual',
        barcode: '123',
      });

      await b.api.get(`/products/${global.id}`).expect(200);
      await b.api.get(`/products/${priv.id}`).expect(404);
      await b.api.patch(`/products/${priv.id}`).send({ name: 'x' }).expect(404);
      const found = await b.api
        .get('/products')
        .query({ barcode: '123' })
        .expect(200);
      expect(found.body.map((p: { id: string }) => p.id)).toContain(global.id);
      const search = await a.api
        .get('/products')
        .query({ search: 'secr' })
        .expect(200);
      expect(search.body).toHaveLength(1);
    });

    it('validates input', async () => {
      const user = await signUpWithHousehold(app, 'Wes');
      await user.api
        .post('/products')
        .send({ name: 'X', unit: 'oz' })
        .expect(400);
      await user.api.post('/products').send({ unit: 'g' }).expect(400);
      await user.api.get('/products/not-a-uuid').expect(400);
    });

    it('lets only admins edit and delete, and keeps products that have stock', async () => {
      const admin = await signUpWithHousehold(app, 'Xena');
      const member = await joinAs(admin, 'Yan');
      const product = await createProduct(member, { category: 'Grain' });

      await member.api
        .patch(`/products/${product.id}`)
        .send({ name: 'Basmati' })
        .expect(403);
      await member.api.delete(`/products/${product.id}`).expect(403);
      const updated = await admin.api
        .patch(`/products/${product.id}`)
        .send({ name: 'Basmati', category: null })
        .expect(200);
      expect(updated.body.name).toBe('Basmati');
      expect(updated.body.category).toBeUndefined();

      const [location] = (await admin.api.get('/storage-locations')).body;
      const batch = await admin.api
        .post('/stock-batches')
        .send({
          productId: product.id,
          locationId: location.id,
          expiryDate: EXPIRY,
          quantity: 1,
        })
        .expect(201);
      await admin.api.delete(`/products/${product.id}`).expect(409);
      await admin.api.delete(`/stock-batches/${batch.body.id}`).expect(204);
      await admin.api.delete(`/products/${product.id}`).expect(204);
      await admin.api.get(`/products/${product.id}`).expect(404);
    });
  });

  describe('stock batches', () => {
    it('merges identical product, location and expiry date', async () => {
      const user = await signUpWithHousehold(app, 'Zoe');
      const [location] = (await user.api.get('/storage-locations')).body;
      const product = await createProduct(user);
      const body = {
        productId: product.id,
        locationId: location.id,
        expiryDate: EXPIRY,
      };
      const first = await user.api
        .post('/stock-batches')
        .send({ ...body, quantity: 2 })
        .expect(201);
      const second = await user.api
        .post('/stock-batches')
        .send({ ...body, quantity: 3 })
        .expect(201);
      expect(second.body.id).toBe(first.body.id);
      expect(second.body.quantity).toBe(5);

      const list = await user.api
        .get('/stock-batches')
        .query({ productId: product.id })
        .expect(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({
        quantity: 5,
        expiryStatus: expect.any(String),
        product: { id: product.id },
        location: { id: location.id },
      });
    });

    it('allows quantity 0, moves with merge and validates input', async () => {
      const user = await signUpWithHousehold(app, 'Abe');
      const [freezer, pantry] = (await user.api.get('/storage-locations')).body;
      const product = await createProduct(user);
      const add = (locationId: string, quantity: number) =>
        user.api
          .post('/stock-batches')
          .send({
            productId: product.id,
            locationId,
            expiryDate: EXPIRY,
            quantity,
          })
          .expect(201);
      const a = (await add(freezer.id, 1)).body;
      const b = (await add(pantry.id, 4)).body;

      await user.api
        .patch(`/stock-batches/${a.id}`)
        .send({ quantity: 0 })
        .expect(200);
      await user.api
        .patch(`/stock-batches/${a.id}`)
        .send({ quantity: -1 })
        .expect(400);
      await user.api
        .patch(`/stock-batches/${a.id}`)
        .send({ quantity: 1.5 })
        .expect(400);
      await user.api.patch(`/stock-batches/${a.id}`).send({}).expect(400);
      await user.api
        .post('/stock-batches')
        .send({
          productId: product.id,
          locationId: pantry.id,
          expiryDate: '2027-02-30',
          quantity: 1,
        })
        .expect(400);

      const moved = await user.api
        .patch(`/stock-batches/${a.id}`)
        .send({ locationId: pantry.id, quantity: 2 })
        .expect(200);
      expect(moved.body).toMatchObject({ id: b.id, quantity: 6 });
      expect((await user.api.get('/stock-batches')).body).toHaveLength(1);
    });

    it('isolates households and rejects foreign products/locations', async () => {
      const a = await signUpWithHousehold(app, 'Bob');
      const b = await signUpWithHousehold(app, 'Cat');
      const [locationA] = (await a.api.get('/storage-locations')).body;
      const [locationB] = (await b.api.get('/storage-locations')).body;
      const priv = await createProduct(a, { scope: 'household' });
      const shared = await createProduct(a);
      const base = { expiryDate: EXPIRY, quantity: 1 };

      await b.api
        .post('/stock-batches')
        .send({ ...base, productId: priv.id, locationId: locationB.id })
        .expect(404);
      await b.api
        .post('/stock-batches')
        .send({ ...base, productId: shared.id, locationId: locationA.id })
        .expect(404);
      const batch = await a.api
        .post('/stock-batches')
        .send({ ...base, productId: shared.id, locationId: locationA.id })
        .expect(201);

      expect((await b.api.get('/stock-batches')).body).toEqual([]);
      await b.api
        .patch(`/stock-batches/${batch.body.id}`)
        .send({ quantity: 9 })
        .expect(404);
      await b.api.delete(`/stock-batches/${batch.body.id}`).expect(404);
      await a.api
        .patch(`/stock-batches/${batch.body.id}`)
        .send({ locationId: locationB.id })
        .expect(404);
    });

    it('merges concurrent additions without losing quantity', async () => {
      const user = await signUpWithHousehold(app, 'Dan');
      const [location] = (await user.api.get('/storage-locations')).body;
      const product = await createProduct(user);
      await Promise.all(
        Array.from({ length: 5 }, () =>
          user.api
            .post('/stock-batches')
            .send({
              productId: product.id,
              locationId: location.id,
              expiryDate: EXPIRY,
              quantity: 1,
            })
            .expect(201),
        ),
      );
      const list = (await user.api.get('/stock-batches')).body;
      expect(list).toHaveLength(1);
      expect(list[0].quantity).toBe(5);
    });
  });
});
