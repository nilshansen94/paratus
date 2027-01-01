import {
  Member,
  Product,
  ProductCategory,
  StockBatchDetail,
  StorageLocation,
} from '@paratus/shared';

export const PANTRY: StorageLocation = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Vorratskammer',
};
export const FREEZER: StorageLocation = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Gefrierer',
};
export const CELLAR: StorageLocation = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Keller',
};
export const LOCATIONS: StorageLocation[] = [PANTRY, FREEZER, CELLAR];

export const RICE: Product = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  barcode: '4001234567890',
  name: 'Basmati Rice',
  unit: 'kg',
  amount: 1,
  category: 'Grains',
  brand: 'Golden Fields',
  quantityText: '1 kg',
  nutriScore: 'a',
  allergens: [],
  ingredients: 'Basmati rice',
  imageUrl: 'https://images.openfoodfacts.org/basmati.jpg',
  scope: 'global',
  source: 'open-food-facts',
};
export const PEAS: Product = {
  id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  name: 'Frozen Peas',
  unit: 'pack',
  scope: 'household',
  source: 'manual',
};

export const BATCHES: StockBatchDetail[] = [
  {
    id: 'c0000000-0000-4000-8000-000000000001',
    productId: RICE.id,
    locationId: PANTRY.id,
    expiryDate: '2027-08-15',
    quantity: 2,
    product: RICE,
    location: PANTRY,
    expiryStatus: 'long-lasting',
  },
  {
    id: 'c0000000-0000-4000-8000-000000000002',
    productId: RICE.id,
    locationId: CELLAR.id,
    expiryDate: '2026-12-20',
    quantity: 1,
    product: RICE,
    location: CELLAR,
    expiryStatus: 'expiring-soon',
  },
  {
    id: 'c0000000-0000-4000-8000-000000000003',
    productId: PEAS.id,
    locationId: FREEZER.id,
    expiryDate: '2026-11-01',
    quantity: 3,
    product: PEAS,
    location: FREEZER,
    expiryStatus: 'expired',
  },
  {
    id: 'c0000000-0000-4000-8000-000000000004',
    productId: PEAS.id,
    locationId: FREEZER.id,
    expiryDate: '2027-03-10',
    quantity: 0,
    product: PEAS,
    location: FREEZER,
    expiryStatus: 'long-lasting',
  },
];

export const GRAINS: ProductCategory = {
  id: 'e0000000-0000-4000-8000-000000000001',
  name: 'Grains',
};

/** Same stock as `BATCHES`, with the rice sorted into `GRAINS`. */
export const CATEGORIZED_BATCHES: StockBatchDetail[] = BATCHES.map((batch) =>
  batch.productId === RICE.id ? { ...batch, categoryId: GRAINS.id } : batch,
);

export const MEMBERS: Member[] = [
  {
    id: 'd0000000-0000-4000-8000-000000000001',
    displayName: 'Anna',
    role: 'admin',
  },
  {
    id: 'd0000000-0000-4000-8000-000000000002',
    displayName: 'Ben',
    role: 'member',
  },
];
