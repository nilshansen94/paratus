import { inject, Service } from '@angular/core';
import {
  imageUrlSchema,
  NutriScore,
  nutriScoreSchema,
  OFF_MAX_LENGTH,
  RegisterOffProductRequest,
  Unit,
} from '@paratus/shared';
import { OffRateLimiter } from './off-rate-limiter';

const OFF_PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';
const OFF_FIELDS = [
  'product_name',
  'brands',
  'quantity',
  'categories',
  'ingredients_text',
  'nutriscore_grade',
  'allergens_tags',
  'image_front_url',
].join(',');
const TIMEOUT_MS = 10_000;
const DEFAULT_RETRY_AFTER_MS = 60_000;

/** Open Food Facts could not be reached or answered with an error. */
export class OffUnavailableError extends Error {}

interface OffProduct {
  product_name?: unknown;
  brands?: unknown;
  quantity?: unknown;
  categories?: unknown;
  ingredients_text?: unknown;
  nutriscore_grade?: unknown;
  allergens_tags?: unknown;
  image_front_url?: unknown;
}

const text = (value: unknown, max: number): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, max).trim();
  return trimmed || undefined;
};

const httpsUrl = (value: unknown): string | undefined => {
  const url = text(value, OFF_MAX_LENGTH.imageUrl);
  return url && imageUrlSchema.safeParse(url).success ? url : undefined;
};

/** Derives the unit from texts like "500 g" or "1,5 l"; anything else is a pack. */
export function unitOfQuantity(quantity: string | undefined): Unit {
  const match = quantity?.match(/\d\s*(kg|g|ml|l)\b/i);
  return (match?.[1].toLowerCase() as Unit | undefined) ?? 'pack';
}

/** Maps an Open Food Facts product; `null` if it has no usable name. */
export function mapOffProduct(
  barcode: string,
  product: OffProduct,
): RegisterOffProductRequest | null {
  const name = text(product.product_name, OFF_MAX_LENGTH.name);
  if (!name) return null;
  const quantityText = text(product.quantity, OFF_MAX_LENGTH.short);
  const category = text(
    typeof product.categories === 'string'
      ? product.categories.split(',')[0]
      : undefined,
    OFF_MAX_LENGTH.short,
  );
  const brand = text(
    typeof product.brands === 'string'
      ? product.brands.split(',')[0]
      : undefined,
    OFF_MAX_LENGTH.short,
  );
  const ingredients = text(
    product.ingredients_text,
    OFF_MAX_LENGTH.ingredients,
  );
  const nutriScore: NutriScore | undefined = nutriScoreSchema.safeParse(
    product.nutriscore_grade,
  ).data;
  const allergens = Array.isArray(product.allergens_tags)
    ? product.allergens_tags
        .map((tag) =>
          text(String(tag).replace(/^[a-z]{2}:/, ''), OFF_MAX_LENGTH.short),
        )
        .filter((tag): tag is string => tag !== undefined)
        .slice(0, OFF_MAX_LENGTH.allergens)
    : [];
  const imageUrl = httpsUrl(product.image_front_url);
  return {
    barcode,
    name,
    unit: unitOfQuantity(quantityText),
    ...(category ? { category } : {}),
    ...(brand ? { brand } : {}),
    ...(quantityText ? { quantityText } : {}),
    ...(ingredients ? { ingredients } : {}),
    ...(nutriScore ? { nutriScore } : {}),
    ...(allergens.length ? { allergens } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  };
}

/** Queries Open Food Facts directly from the device so the rate limit applies per user. */
@Service()
export class OpenFoodFactsClient {
  private readonly limiter = inject(OffRateLimiter);

  /** Seconds to wait before the next request is allowed; 0 when not waiting. */
  readonly waitSeconds = this.limiter.waitSeconds;

  /** @returns the product, `null` if unknown or without a name. @throws OffUnavailableError */
  async fetchProduct(
    barcode: string,
  ): Promise<RegisterOffProductRequest | null> {
    const url = `${OFF_PRODUCT_URL}/${encodeURIComponent(barcode)}.json?fields=${OFF_FIELDS}`;
    let response: Response;
    try {
      response = await this.limiter.run(() =>
        fetch(url, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
      );
    } catch {
      throw new OffUnavailableError('Open Food Facts is not reachable');
    }
    if (response.status === 429) {
      const seconds = Number(response.headers.get('Retry-After'));
      this.limiter.blockFor(
        Number.isFinite(seconds) && seconds > 0
          ? seconds * 1000
          : DEFAULT_RETRY_AFTER_MS,
      );
      throw new OffUnavailableError('Open Food Facts rate limit reached');
    }
    if (response.status === 404) return null;
    if (!response.ok) {
      throw new OffUnavailableError(
        `Open Food Facts answered ${response.status}`,
      );
    }
    try {
      const body = (await response.json()) as {
        status?: unknown;
        product?: OffProduct;
      };
      return body.status === 1 && body.product
        ? mapOffProduct(barcode, body.product)
        : null;
    } catch {
      throw new OffUnavailableError('Open Food Facts sent an invalid answer');
    }
  }
}
