import {
  UNITS,
  expiryDateSchema,
  getExpiryStatus,
  memberSchema,
  productSchema,
  reminderLeadTimesSchema,
  stockBatchSchema,
} from './index';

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

  it('allows at most three unique positive lead times', () => {
    expect(reminderLeadTimesSchema.safeParse([30, 14, 7]).success).toBe(true);
    expect(reminderLeadTimesSchema.safeParse([30, 14, 7, 1]).success).toBe(
      false,
    );
    expect(reminderLeadTimesSchema.safeParse([7, 7]).success).toBe(false);
    expect(reminderLeadTimesSchema.safeParse([0]).success).toBe(false);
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
