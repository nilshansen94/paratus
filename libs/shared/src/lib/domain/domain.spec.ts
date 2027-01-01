import {
  barcodeSchema,
  categoryTotal,
  expiryDateSchema,
  getExpiryStatus,
  hasOtherStock,
  memberSchema,
  parseQuantity,
  planReminders,
  productSchema,
  reminderLeadTimesSchema,
  StockBatchDetail,
  stockBatchSchema,
  summarizeStockByProduct,
  UNITS,
} from './index';
import {
  createHouseholdRequestSchema,
  createProductRequestSchema,
  registerOffProductRequestSchema,
  updateProductRequestSchema,
  updateStockBatchRequestSchema,
} from '../api';

const uuid = '3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e';

describe('domain schemas', () => {
  it('has the fixed unit list', () => {
    expect(UNITS).toEqual(['g', 'kg', 'ml', 'l', 'pack']);
  });

  it('accepts only valid YYYY-MM-DD dates', () => {
    expect(expiryDateSchema.safeParse('2026-02-28').success).toBe(true);
    expect(expiryDateSchema.safeParse('2026-02-30').success).toBe(false);
    expect(expiryDateSchema.safeParse('2026-02-28T00:00:00Z').success).toBe(
      false,
    );
  });

  it('requires name and unit on products; barcode and category are optional', () => {
    const base = { id: uuid, scope: 'global', source: 'manual' };
    expect(
      productSchema.safeParse({ ...base, name: 'Rice', unit: 'kg' }).success,
    ).toBe(true);
    expect(
      productSchema.safeParse({ ...base, name: '', unit: 'kg' }).success,
    ).toBe(false);
    expect(
      productSchema.safeParse({ ...base, name: 'Rice', unit: 'oz' }).success,
    ).toBe(false);
  });

  it('requires whole-number, non-negative quantities', () => {
    const batch = {
      id: uuid,
      productId: uuid,
      locationId: uuid,
      expiryDate: '2026-12-01',
    };
    expect(stockBatchSchema.safeParse({ ...batch, quantity: 0 }).success).toBe(
      true,
    );
    expect(
      stockBatchSchema.safeParse({ ...batch, quantity: 1.5 }).success,
    ).toBe(false);
    expect(stockBatchSchema.safeParse({ ...batch, quantity: -1 }).success).toBe(
      false,
    );
  });

  it('allows at most three unique non-negative lead times', () => {
    expect(reminderLeadTimesSchema.safeParse([30, 14, 7]).success).toBe(true);
    expect(reminderLeadTimesSchema.safeParse([30, 14, 7, 1]).success).toBe(
      false,
    );
    expect(reminderLeadTimesSchema.safeParse([7, 7]).success).toBe(false);
    expect(reminderLeadTimesSchema.safeParse([0]).success).toBe(true);
    expect(reminderLeadTimesSchema.safeParse([-1]).success).toBe(false);
  });

  it('restricts member roles', () => {
    expect(
      memberSchema.safeParse({ id: uuid, displayName: 'A', role: 'owner' })
        .success,
    ).toBe(false);
  });
});

describe('getExpiryStatus', () => {
  it('classifies dates', () => {
    expect(getExpiryStatus('2026-01-01', '2026-01-02')).toBe('expired');
    expect(getExpiryStatus('2026-01-02', '2026-01-02')).toBe('expiring-soon');
    expect(getExpiryStatus('2026-02-02', '2026-01-02')).toBe('expiring-soon');
    expect(getExpiryStatus('2026-02-03', '2026-01-02')).toBe('long-lasting');
    expect(getExpiryStatus('2026-02-28', '2026-01-31')).toBe('expiring-soon');
    expect(getExpiryStatus('2026-03-01', '2026-01-31')).toBe('long-lasting');
  });
});

describe('summarizeStockByProduct', () => {
  const product = (id: string, name: string) => ({
    id,
    name,
    unit: 'pack' as const,
    scope: 'global' as const,
    source: 'manual' as const,
  });
  const rice = product(uuid, 'Rice');
  const batch = (
    quantity: number,
    expiryDate: string,
    expiryStatus: StockBatchDetail['expiryStatus'],
  ): StockBatchDetail => ({
    id: uuid,
    productId: rice.id,
    locationId: uuid,
    expiryDate,
    quantity,
    product: rice,
    location: { id: uuid, name: 'Pantry' },
    expiryStatus,
  });

  it('sums quantities and picks the worst status', () => {
    const [summary] = summarizeStockByProduct([
      batch(2, '2027-08-15', 'long-lasting'),
      batch(1, '2026-12-20', 'expiring-soon'),
    ]);
    expect(summary.totalQuantity).toBe(3);
    expect(summary.status).toBe('expiring-soon');
    expect(summary.nextExpiry).toBe('2026-12-20');
  });

  it('ignores empty batches for the status', () => {
    const [summary] = summarizeStockByProduct([
      batch(0, '2026-01-01', 'expired'),
      batch(4, '2027-08-15', 'long-lasting'),
    ]);
    expect(summary.status).toBe('long-lasting');
    expect(summary.statuses).toEqual(['long-lasting']);
  });

  it('has no status if nothing is in stock', () => {
    const [summary] = summarizeStockByProduct([
      batch(0, '2026-01-01', 'expired'),
    ]);
    expect(summary.totalQuantity).toBe(0);
    expect(summary.status).toBeNull();
    expect(summary.nextExpiry).toBeNull();
  });
});

describe('categoryTotal', () => {
  it('multiplies the package count by the amount per package', () => {
    expect(categoryTotal([{ unit: 'g', amount: 450, quantity: 3 }])).toEqual({
      value: 1.35,
      unit: 'kg',
    });
  });

  it('treats products without an amount as packs', () => {
    expect(categoryTotal([{ unit: 'g', quantity: 3 }])).toEqual({
      value: 3,
      unit: 'pack',
    });
  });

  it('sums mass in kg and volume in l', () => {
    expect(
      categoryTotal([
        { unit: 'g', amount: 500, quantity: 1 },
        { unit: 'kg', amount: 1, quantity: 2 },
      ]),
    ).toEqual({ value: 2.5, unit: 'kg' });
    expect(
      categoryTotal([
        { unit: 'ml', amount: 250, quantity: 1 },
        { unit: 'l', amount: 1, quantity: 1 },
      ]),
    ).toEqual({ value: 1.25, unit: 'l' });
  });

  it('converts 1 l = 1 kg towards the larger group and prefers kg on a tie', () => {
    const kg = { unit: 'kg', amount: 1, quantity: 2 } as const;
    const l = { unit: 'l', amount: 1, quantity: 1 } as const;
    expect(categoryTotal([kg, kg, l])).toEqual({ value: 5, unit: 'kg' });
    expect(categoryTotal([kg, l, l])).toEqual({ value: 4, unit: 'l' });
    expect(categoryTotal([kg, l])).toEqual({ value: 3, unit: 'kg' });
  });

  it('counts packs only if nothing else can be summed', () => {
    const packs = [
      { unit: 'pack', quantity: 2 },
      { unit: 'pack', quantity: 3 },
    ] as const;
    expect(categoryTotal(packs)).toEqual({ value: 5, unit: 'pack' });
    expect(
      categoryTotal([...packs, { unit: 'kg', amount: 1, quantity: 1 }]),
    ).toEqual({
      value: 1,
      unit: 'kg',
    });
  });

  it('has no total without stock', () => {
    expect(categoryTotal([])).toBeNull();
    expect(categoryTotal([{ unit: 'kg', quantity: 0 }])).toBeNull();
  });
});

describe('updateStockBatchRequestSchema', () => {
  it('requires quantity or locationId', () => {
    expect(updateStockBatchRequestSchema.safeParse({}).success).toBe(false);
    expect(
      updateStockBatchRequestSchema.safeParse({ quantity: 0 }).success,
    ).toBe(true);
    expect(
      updateStockBatchRequestSchema.safeParse({ locationId: uuid }).success,
    ).toBe(true);
    expect(
      updateStockBatchRequestSchema.safeParse({ quantity: -1 }).success,
    ).toBe(false);
  });
});

describe('request schemas', () => {
  it('drops a requested product scope and rejects empty updates', () => {
    expect(
      createProductRequestSchema.parse({
        name: 'Rice',
        unit: 'kg',
        amount: 1,
        scope: 'global',
      }),
    ).toEqual({ name: 'Rice', unit: 'kg', amount: 1 });
    expect(
      createProductRequestSchema.safeParse({ name: 'Rice', unit: 'kg' })
        .success,
    ).toBe(false);
    expect(
      createProductRequestSchema.safeParse({ name: 'Tape', unit: 'pack' })
        .success,
    ).toBe(true);
    expect(updateProductRequestSchema.safeParse({}).success).toBe(false);
    expect(
      updateProductRequestSchema.safeParse({ category: null }).success,
    ).toBe(true);
  });

  it('validates barcodes and Open Food Facts registrations', () => {
    expect(barcodeSchema.safeParse('4001234567890').success).toBe(true);
    expect(barcodeSchema.safeParse('1234567').success).toBe(false);
    expect(barcodeSchema.safeParse('12345678a').success).toBe(false);
    const valid = { barcode: '4001234567890', name: 'Milk', unit: 'l' };
    expect(registerOffProductRequestSchema.safeParse(valid).success).toBe(true);
    expect(
      registerOffProductRequestSchema.safeParse({ ...valid, unit: 'oz' })
        .success,
    ).toBe(false);
    expect(
      registerOffProductRequestSchema.safeParse({
        ...valid,
        allergens: Array.from({ length: 31 }, () => 'milk'),
      }).success,
    ).toBe(false);
  });

  it('requires a household name', () => {
    expect(createHouseholdRequestSchema.safeParse({ name: ' ' }).success).toBe(
      false,
    );
  });
});

describe('hasOtherStock', () => {
  const batches = [
    { id: 'a', quantity: 1 },
    { id: 'b', quantity: 0 },
    { id: 'c', quantity: 4 },
  ];

  it('is true if another batch holds stock', () => {
    expect(hasOtherStock(batches, 'a')).toBe(true);
  });

  it('ignores the batch itself and batches at 0', () => {
    expect(hasOtherStock(batches.slice(0, 2), 'a')).toBe(false);
    expect(hasOtherStock([{ id: 'a', quantity: 1 }], 'a')).toBe(false);
  });
});

describe('product image url', () => {
  it('accepts https urls only', () => {
    const base = {
      barcode: '12345678',
      name: 'Rice',
      unit: 'g',
    };
    const parse = (imageUrl: string) =>
      registerOffProductRequestSchema.safeParse({ ...base, imageUrl }).success;
    expect(parse('https://images.openfoodfacts.org/a.jpg')).toBe(true);
    expect(parse('http://images.openfoodfacts.org/a.jpg')).toBe(false);
    expect(parse('javascript:alert(1)')).toBe(false);
  });

  describe('planReminders', () => {
    const a = '00000000-0000-4000-8000-00000000000a';
    const b = '00000000-0000-4000-8000-00000000000b';

    it('bundles products per day and includes the expiry day itself', () => {
      const plan = planReminders(
        [
          { productId: a, expiryDate: '2026-01-10' },
          { productId: b, expiryDate: '2026-01-10' },
          { productId: a, expiryDate: '2026-01-20' },
        ],
        [7, 0],
        '2026-01-01',
      );
      expect(plan).toEqual([
        { date: '2026-01-03', productCount: 2 },
        { date: '2026-01-10', productCount: 2 },
        { date: '2026-01-13', productCount: 1 },
        { date: '2026-01-20', productCount: 1 },
      ]);
    });

    it('counts a product once per day and skips past and distant dates', () => {
      const plan = planReminders(
        [
          { productId: a, expiryDate: '2026-01-08' },
          { productId: a, expiryDate: '2026-01-08' },
          { productId: b, expiryDate: '2025-12-30' },
          { productId: b, expiryDate: '2026-06-01' },
        ],
        [7],
        '2026-01-01',
        30,
      );
      expect(plan).toEqual([{ date: '2026-01-01', productCount: 1 }]);
    });
  });
});

describe('parseQuantity', () => {
  it.each([
    ['450 g', { unit: 'g', amount: 450 }],
    ['1,5 l', { unit: 'l', amount: 1.5 }],
    ['500g', { unit: 'g', amount: 500 }],
    ['4 x 125 g', { unit: 'g', amount: 500 }],
    ['33 cl', { unit: 'ml', amount: 330 }],
    ['2 dl', { unit: 'ml', amount: 200 }],
    ['0.5 kg', { unit: 'kg', amount: 0.5 }],
  ])('parses %s', (text, expected) => {
    expect(parseQuantity(text)).toEqual(expected);
  });

  it('returns null without a recognizable amount', () => {
    expect(parseQuantity('6 slices')).toBeNull();
    expect(parseQuantity(undefined)).toBeNull();
  });
});
