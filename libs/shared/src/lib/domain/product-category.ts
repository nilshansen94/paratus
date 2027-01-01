import { z } from 'zod';
import { Unit } from './unit';

export const CATEGORY_NAME_MAX = 100;

/** User-defined, flat (no nesting) household category that groups similar products. */
export const productCategorySchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(CATEGORY_NAME_MAX),
});
export type ProductCategory = z.infer<typeof productCategorySchema>;

export type CategoryTotalUnit = 'kg' | 'l' | 'pack';

export interface CategoryTotal {
  value: number;
  unit: CategoryTotalUnit;
}

const MASS_FACTOR: Partial<Record<Unit, number>> = { g: 0.001, kg: 1 };
const VOLUME_FACTOR: Partial<Record<Unit, number>> = { ml: 0.001, l: 1 };

const round = (value: number): number => Math.round(value * 100) / 100;

/**
 * Total stock of a category: quantity (packages) × amount per package. Mass (g, kg) and volume (ml, l) are combined with
 * 1 l = 1 kg; the unit of the larger group (more products) wins, kg on a tie.
 * Packs, and products without an amount, are only summed if the category holds nothing else. Products without
 * stock are ignored. `null` if no total can be calculated.
 */
export function categoryTotal(
  products: readonly { unit: Unit; amount?: number; quantity: number }[],
): CategoryTotal | null {
  let mass = 0;
  let volume = 0;
  let packs = 0;
  let massProducts = 0;
  let volumeProducts = 0;
  for (const { unit, amount, quantity } of products) {
    if (quantity <= 0) continue;
    const massFactor = MASS_FACTOR[unit];
    const volumeFactor = VOLUME_FACTOR[unit];
    if (amount === undefined) {
      packs += quantity;
    } else if (massFactor !== undefined) {
      mass += quantity * amount * massFactor;
      massProducts++;
    } else if (volumeFactor !== undefined) {
      volume += quantity * amount * volumeFactor;
      volumeProducts++;
    } else {
      packs += quantity;
    }
  }
  if (massProducts + volumeProducts > 0) {
    return {
      value: round(mass + volume),
      unit: volumeProducts > massProducts ? 'l' : 'kg',
    };
  }
  return packs > 0 ? { value: packs, unit: 'pack' } : null;
}
