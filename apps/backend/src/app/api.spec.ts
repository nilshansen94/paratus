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
        .send({ name: 'Rice', unit: 'kg', amount: 1, ...body })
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

  describe('reminder preferences', () => {
    it('defaults to one week, saves per user and validates', async () => {
      const user = await signUp(app, 'Remi');
      const other = await signUp(app, 'Other');
      const read = async (u: TestUser) =>
        (await u.api.get('/me/reminders').expect(200)).body;
      expect(await read(user)).toEqual({ leadTimesDays: [7] });

      const saved = await user.api
        .put('/me/reminders')
        .send({ leadTimesDays: [0, 30] })
        .expect(200);
      expect(saved.body).toEqual({ leadTimesDays: [0, 30] });
      expect(await read(user)).toEqual({ leadTimesDays: [0, 30] });
      expect(await read(other)).toEqual({ leadTimesDays: [7] });

      await user.api
        .put('/me/reminders')
        .send({ leadTimesDays: [] })
        .expect(200);
      expect(await read(user)).toEqual({ leadTimesDays: [] });
      for (const leadTimesDays of [[-1], [1, 1], [1, 2, 3, 4]]) {
        await user.api.put('/me/reminders').send({ leadTimesDays }).expect(400);
      }
    });
  });

  describe('households', () => {
    it('creates a household without locations and an admin', async () => {
      const user = await signUp(app, 'Anna');
      await user.api.post('/households').send({ name: 'Home' }).expect(201);
      const me = await user.api.get('/me').expect(200);
      expect(me.body.role).toBe('admin');
      const locations = await user.api.get('/storage-locations').expect(200);
      expect(locations.body).toEqual([]);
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
        .expect(400);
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

  describe('account deletion', () => {
    it('applies the last-admin rule and removes the user', async () => {
      const admin = await signUpWithHousehold(app, 'Rita');
      const member = await joinAs(admin, 'Sven');
      await admin.api
        .patch(`/members/${admin.id}`)
        .send({ role: 'member' })
        .expect(400);
      await admin.api.delete('/members/me').expect(409);
      await member.api.delete('/members/me').expect(204);
      await member.api.get('/me').expect(401);
      expect((await admin.api.get('/members')).body).toHaveLength(1);

      await admin.api.delete('/members/me').expect(204);
      await admin.api.get('/me').expect(401);
    });

    it('deletes a user without household', async () => {
      const user = await signUp(app, 'Tina');
      await user.api.delete('/members/me').expect(204);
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
    it('creates manual products as household-private, ignoring a requested scope', async () => {
      const a = await signUpWithHousehold(app, 'Uma');
      const b = await signUpWithHousehold(app, 'Vic');
      const priv = await createProduct(a, {
        name: 'Secret',
        barcode: '123',
        scope: 'global',
      });
      expect(priv).toMatchObject({
        scope: 'household',
        source: 'manual',
        barcode: '123',
      });

      await b.api.get(`/products/${priv.id}`).expect(404);
      await b.api.patch(`/products/${priv.id}`).send({ name: 'x' }).expect(404);
      const found = await b.api
        .get('/products')
        .query({ barcode: '123' })
        .expect(200);
      expect(found.body).toEqual([]);
      const search = await a.api
        .get('/products')
        .query({ search: 'secr' })
        .expect(200);
      expect(search.body).toHaveLength(1);
    });

    describe('barcode lookup and Open Food Facts registration', () => {
      const off = (barcode: string, body: object = {}) => ({
        barcode,
        name: 'Nutella',
        unit: 'g',
        brand: 'Ferrero',
        quantityText: '450 g',
        nutriScore: 'e',
        allergens: ['milk', 'nuts'],
        imageUrl: 'https://images.openfoodfacts.org/front.jpg',
        ...body,
      });

      it('answers 404 for unknown barcodes and validates the barcode', async () => {
        const user = await signUpWithHousehold(app, 'Ola');
        await user.api
          .get('/products/lookup')
          .query({ barcode: '40000000' })
          .expect(404);
        await user.api
          .get('/products/lookup')
          .query({ barcode: 'abc' })
          .expect(400);
        await user.api.get('/products/lookup').expect(400);
      });

      it('stores client-fetched data globally and serves it to every household', async () => {
        const a = await signUpWithHousehold(app, 'Pia');
        const b = await signUpWithHousehold(app, 'Quin');
        const created = await a.api
          .post('/products/off')
          .send(off('4001000000011'))
          .expect(201);
        expect(created.body).toMatchObject({
          scope: 'global',
          source: 'open-food-facts',
          barcode: '4001000000011',
          brand: 'Ferrero',
          nutriScore: 'e',
          allergens: ['milk', 'nuts'],
          imageUrl: 'https://images.openfoodfacts.org/front.jpg',
        });
        const found = await b.api
          .get('/products/lookup')
          .query({ barcode: '4001000000011' })
          .expect(200);
        expect(found.body.id).toBe(created.body.id);
      });

      it('rejects non-https image urls', async () => {
        const user = await signUpWithHousehold(app, 'Ivo');
        await user.api
          .post('/products/off')
          .send(off('4001000000093', { imageUrl: 'http://example.com/a.jpg' }))
          .expect(400);
      });

      it('keeps the first entry when the barcode is already known', async () => {
        const a = await signUpWithHousehold(app, 'Rex');
        const b = await signUpWithHousehold(app, 'Sue');
        const first = await a.api
          .post('/products/off')
          .send(off('4001000000028'))
          .expect(201);
        const second = await b.api
          .post('/products/off')
          .send(off('4001000000028', { name: 'Changed' }))
          .expect(201);
        expect(second.body).toMatchObject({
          id: first.body.id,
          name: 'Nutella',
        });
      });

      it('creates a single product for concurrent registrations', async () => {
        const user = await signUpWithHousehold(app, 'Tom');
        const results = await Promise.all(
          Array.from({ length: 4 }, () =>
            user.api
              .post('/products/off')
              .send(off('4001000000035'))
              .expect(201),
          ),
        );
        expect(new Set(results.map((r) => r.body.id)).size).toBe(1);
      });

      it('prefers the household product over an unseen one and validates input', async () => {
        const user = await signUpWithHousehold(app, 'Uli');
        const own = await createProduct(user, { barcode: '4001000000042' });
        const registered = await user.api
          .post('/products/off')
          .send(off('4001000000042'))
          .expect(201);
        expect(registered.body.id).toBe(own.id);
        await user.api
          .post('/products/off')
          .send(off('4001000000059', { unit: 'oz' }))
          .expect(400);
        await user.api
          .post('/products/off')
          .send(off('12', { name: 'x' }))
          .expect(400);
        await user.api
          .post('/products/off')
          .send(off('4001000000059', { name: 'x'.repeat(201) }))
          .expect(400);
      });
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
      await admin.api.get(`/products/${product.id}`).expect(404);

      const unused = await createProduct(member);
      await admin.api.delete(`/products/${unused.id}`).expect(204);
      await admin.api.get(`/products/${unused.id}`).expect(404);
    });

    it('copies a global product on admin edit and moves only that household to the copy', async () => {
      const admin = await signUpWithHousehold(app, 'Olga');
      const member = await joinAs(admin, 'Otto');
      const other = await signUpWithHousehold(app, 'Paul');
      const barcode = '4000417025005';
      const global = (
        await admin.api
          .post('/products/off')
          .send({ barcode, name: 'Oats', unit: 'g', amount: 500 })
          .expect(201)
      ).body;
      expect(global.scope).toBe('global');
      const stockOf = async (user: TestUser, productId: string) => {
        const [location] = (await user.api.get('/storage-locations')).body;
        return user.api
          .post('/stock-batches')
          .send({
            productId,
            locationId: location.id,
            expiryDate: EXPIRY,
            quantity: 1,
          })
          .expect(201);
      };
      const batch = await stockOf(admin, global.id);
      const otherBatch = await stockOf(other, global.id);
      const category = (
        await admin.api
          .post('/product-categories')
          .send({ name: 'Cereal' })
          .expect(201)
      ).body;
      await admin.api
        .put('/product-categories/assignments')
        .send({ productIds: [global.id], categoryId: category.id })
        .expect(204);

      await member.api
        .patch(`/products/${global.id}`)
        .send({ amount: 750 })
        .expect(403);
      const copy = (
        await admin.api
          .patch(`/products/${global.id}`)
          .send({ amount: 750 })
          .expect(200)
      ).body;
      expect(copy).toMatchObject({
        scope: 'household',
        source: 'override',
        name: 'Oats',
        amount: 750,
        barcode,
      });
      expect(copy.id).not.toBe(global.id);

      expect(
        (await other.api.get(`/products/${global.id}`).expect(200)).body.amount,
      ).toBe(500);
      await other.api.get(`/products/${copy.id}`).expect(404);
      const lookup = async (user: TestUser) =>
        (await user.api.get('/products/lookup').query({ barcode }).expect(200))
          .body;
      expect((await lookup(admin)).id).toBe(copy.id);
      expect((await lookup(other)).id).toBe(global.id);
      const listed = async (user: TestUser) =>
        (await user.api.get('/products').query({ barcode }).expect(200)).body;
      expect((await listed(admin)).map((p: { id: string }) => p.id)).toEqual([
        copy.id,
      ]);
      expect((await listed(other)).map((p: { id: string }) => p.id)).toEqual([
        global.id,
      ]);

      const adminBatches = (await admin.api.get('/stock-batches').expect(200))
        .body;
      expect(
        adminBatches.find((b: { id: string }) => b.id === batch.body.id),
      ).toMatchObject({
        productId: copy.id,
        categoryId: category.id,
      });
      const otherBatches = (await other.api.get('/stock-batches').expect(200))
        .body;
      expect(
        otherBatches.find((b: { id: string }) => b.id === otherBatch.body.id),
      ).toMatchObject({
        productId: global.id,
      });

      const again = await admin.api
        .patch(`/products/${copy.id}`)
        .send({ amount: 800 })
        .expect(200);
      expect(again.body).toMatchObject({ id: copy.id, amount: 800 });
    });
  });

  describe('product categories', () => {
    const stockOf = async (user: TestUser, product: { id: string }) => {
      const [location] = (await user.api.get('/storage-locations')).body;
      await user.api
        .post('/stock-batches')
        .send({
          productId: product.id,
          locationId: location.id,
          expiryDate: EXPIRY,
          quantity: 1,
        })
        .expect(201);
    };

    it('lets members manage categories and rejects duplicate or invalid names', async () => {
      const admin = await signUpWithHousehold(app, 'Cat Admin');
      const member = await joinAs(admin, 'Cat Member');
      const created = await member.api
        .post('/product-categories')
        .send({ name: ' Pasta ' })
        .expect(201);
      expect(created.body.name).toBe('Pasta');
      await admin.api
        .post('/product-categories')
        .send({ name: 'pasta' })
        .expect(409);
      await admin.api
        .post('/product-categories')
        .send({ name: ' ' })
        .expect(400);
      const renamed = await admin.api
        .patch(`/product-categories/${created.body.id}`)
        .send({ name: 'Noodles' })
        .expect(200);
      expect(renamed.body.name).toBe('Noodles');
      expect((await member.api.get('/product-categories')).body).toEqual([
        renamed.body,
      ]);
    });

    it('assigns several products at once and reports the category with the stock', async () => {
      const user = await signUpWithHousehold(app, 'Cat Bulk');
      const category = (
        await user.api
          .post('/product-categories')
          .send({ name: 'Baking' })
          .expect(201)
      ).body;
      const flour = await createProduct(user, { name: 'Flour' });
      const sugar = await createProduct(user, { name: 'Sugar' });
      await stockOf(user, flour);
      await stockOf(user, sugar);

      await user.api
        .put('/product-categories/assignments')
        .send({ productIds: [flour.id, sugar.id], categoryId: category.id })
        .expect(204);
      const categoryIds = (await user.api.get('/stock-batches')).body.map(
        (batch: { categoryId?: string }) => batch.categoryId,
      );
      expect(categoryIds).toEqual([category.id, category.id]);

      await user.api
        .put('/product-categories/assignments')
        .send({ productIds: [flour.id], categoryId: null })
        .expect(204);
      const batches = (await user.api.get('/stock-batches')).body;
      expect(
        batches.find(
          (b: { product: { id: string } }) => b.product.id === flour.id,
        ).categoryId,
      ).toBeUndefined();
      expect(
        batches.find(
          (b: { product: { id: string } }) => b.product.id === sugar.id,
        ).categoryId,
      ).toBe(category.id);
    });

    it('keeps the stock when a category is deleted', async () => {
      const user = await signUpWithHousehold(app, 'Cat Delete');
      const category = (
        await user.api
          .post('/product-categories')
          .send({ name: 'Tins' })
          .expect(201)
      ).body;
      const product = await createProduct(user);
      await stockOf(user, product);
      await user.api
        .put('/product-categories/assignments')
        .send({ productIds: [product.id], categoryId: category.id })
        .expect(204);
      await user.api.delete(`/product-categories/${category.id}`).expect(204);
      await user.api.delete(`/product-categories/${category.id}`).expect(404);
      const batches = (await user.api.get('/stock-batches')).body;
      expect(batches).toHaveLength(1);
      expect(batches[0].categoryId).toBeUndefined();
    });

    it('isolates households and keeps a global product per household', async () => {
      const a = await signUpWithHousehold(app, 'Cat A');
      const b = await signUpWithHousehold(app, 'Cat B');
      const categoryA = (
        await a.api
          .post('/product-categories')
          .send({ name: 'Drinks' })
          .expect(201)
      ).body;
      const categoryB = (
        await b.api
          .post('/product-categories')
          .send({ name: 'Drinks' })
          .expect(201)
      ).body;
      expect((await b.api.get('/product-categories')).body).toEqual([
        categoryB,
      ]);

      const privateOfB = await createProduct(b, { name: 'Secret' });
      await a.api
        .put('/product-categories/assignments')
        .send({ productIds: [privateOfB.id], categoryId: categoryA.id })
        .expect(404);
      await a.api
        .put('/product-categories/assignments')
        .send({ productIds: [privateOfB.id], categoryId: categoryB.id })
        .expect(404);
      await a.api
        .patch(`/product-categories/${categoryB.id}`)
        .send({ name: 'Hijacked' })
        .expect(404);
      await a.api.delete(`/product-categories/${categoryB.id}`).expect(404);

      const global = (
        await a.api
          .post('/products/off')
          .send({ barcode: '4012345678901', name: 'Cola', unit: 'l' })
          .expect(201)
      ).body;
      await a.api
        .put('/product-categories/assignments')
        .send({ productIds: [global.id], categoryId: categoryA.id })
        .expect(204);
      await stockOf(a, global);
      await stockOf(b, global);
      expect((await a.api.get('/stock-batches')).body[0].categoryId).toBe(
        categoryA.id,
      );
      expect(
        (await b.api.get('/stock-batches')).body.find(
          (batch: { product: { id: string } }) =>
            batch.product.id === global.id,
        ).categoryId,
      ).toBeUndefined();
    });

    it('validates assignment requests', async () => {
      const user = await signUpWithHousehold(app, 'Cat Valid');
      await user.api
        .put('/product-categories/assignments')
        .send({ productIds: [], categoryId: null })
        .expect(400);
      await user.api
        .put('/product-categories/assignments')
        .send({ productIds: ['nope'], categoryId: null })
        .expect(400);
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

    it('removes a private product with its last batch but keeps global products', async () => {
      const user = await signUpWithHousehold(app, 'Eva');
      const [pantry, freezer] = (await user.api.get('/storage-locations')).body;
      const addBatch = async (productId: string, locationId: string) =>
        (
          await user.api
            .post('/stock-batches')
            .send({ productId, locationId, expiryDate: EXPIRY, quantity: 1 })
            .expect(201)
        ).body;

      const priv = await createProduct(user);
      const first = await addBatch(priv.id, pantry.id);
      const second = await addBatch(priv.id, freezer.id);
      await user.api.delete(`/stock-batches/${first.id}`).expect(204);
      await user.api.get(`/products/${priv.id}`).expect(200);
      await user.api.delete(`/stock-batches/${second.id}`).expect(204);
      await user.api.get(`/products/${priv.id}`).expect(404);

      const global = (
        await user.api
          .post('/products/off')
          .send({ barcode: '4001000000100', name: 'Nutella', unit: 'g' })
          .expect(201)
      ).body;
      const globalBatch = await addBatch(global.id, pantry.id);
      await user.api.delete(`/stock-batches/${globalBatch.id}`).expect(204);
      await user.api.get(`/products/${global.id}`).expect(200);
    });

    it('isolates households and rejects foreign products/locations', async () => {
      const a = await signUpWithHousehold(app, 'Bob');
      const b = await signUpWithHousehold(app, 'Cat');
      const [locationA] = (await a.api.get('/storage-locations')).body;
      const [locationB] = (await b.api.get('/storage-locations')).body;
      const priv = await createProduct(a);
      const shared = await createProduct(a, { name: 'Other' });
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
