import { TestBed } from '@angular/core/testing';
import {
  mapOffProduct,
  OffUnavailableError,
  OpenFoodFactsClient,
} from './open-food-facts-client';

const BARCODE = '4001234567890';

describe('Open Food Facts mapping', () => {
  it('derives unit and amount from the quantity text', () => {
    const map = (quantity?: string) =>
      mapOffProduct(BARCODE, { product_name: 'x', quantity });
    expect(map('1,5 L')).toMatchObject({ unit: 'l', amount: 1.5 });
    expect(map('6 x 33 cl')).toMatchObject({ unit: 'ml', amount: 1980 });
    expect(map('6 slices')?.amount).toBeUndefined();
    expect(map()).toMatchObject({ unit: 'pack' });
  });

  it('maps the fields and ignores incomplete products', () => {
    expect(
      mapOffProduct(BARCODE, {
        product_name: ' Nutella ',
        brands: 'Ferrero, Other',
        quantity: '450 g',
        categories: 'Spreads, Sweet',
        nutriscore_grade: 'e',
        allergens_tags: ['en:milk', 'en:nuts'],
        image_front_url: 'https://images.openfoodfacts.org/front.jpg',
      }),
    ).toEqual({
      barcode: BARCODE,
      name: 'Nutella',
      unit: 'g',
      amount: 450,
      brand: 'Ferrero',
      quantityText: '450 g',
      category: 'Spreads',
      nutriScore: 'e',
      allergens: ['milk', 'nuts'],
      imageUrl: 'https://images.openfoodfacts.org/front.jpg',
    });
    expect(
      mapOffProduct(BARCODE, {
        product_name: 'x',
        image_front_url: 'http://insecure.example/a.jpg',
      })?.imageUrl,
    ).toBeUndefined();
    expect(mapOffProduct(BARCODE, { product_name: '  ' })).toBeNull();
    expect(
      mapOffProduct(BARCODE, { product_name: 'x', nutriscore_grade: 'unknown' })
        ?.nutriScore,
    ).toBeUndefined();
  });
});

describe('OpenFoodFactsClient', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  const respond = (response: Response) => {
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  const json = (body: unknown, init?: ResponseInit) =>
    new Response(JSON.stringify(body), init);

  it('fetches and maps a product', async () => {
    const fetchMock = respond(
      json({ status: 1, product: { product_name: 'Milk', quantity: '1 l' } }),
    );
    const product =
      await TestBed.inject(OpenFoodFactsClient).fetchProduct(BARCODE);

    expect(product).toMatchObject({ name: 'Milk', unit: 'l' });
    expect(String(fetchMock.mock.calls[0][0])).toContain(
      `/product/${BARCODE}.json`,
    );
  });

  it('returns null for unknown products', async () => {
    respond(json({ status: 0 }, { status: 404 }));
    await expect(
      TestBed.inject(OpenFoodFactsClient).fetchProduct(BARCODE),
    ).resolves.toBeNull();
  });

  it('reports errors and pauses after HTTP 429', async () => {
    respond(
      new Response('', { status: 429, headers: { 'Retry-After': '30' } }),
    );
    const client = TestBed.inject(OpenFoodFactsClient);
    await expect(client.fetchProduct(BARCODE)).rejects.toBeInstanceOf(
      OffUnavailableError,
    );
    expect(
      JSON.parse(localStorage.getItem('paratus.offRequests') ?? '{}')
        .blockedUntil,
    ).toBeGreaterThan(Date.now() + 25_000);
  });

  it('reports an unreachable server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    await expect(
      TestBed.inject(OpenFoodFactsClient).fetchProduct(BARCODE),
    ).rejects.toBeInstanceOf(OffUnavailableError);
  });
});
