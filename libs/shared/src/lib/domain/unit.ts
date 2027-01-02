import { z } from 'zod';

export const UNITS = ['g', 'kg', 'ml', 'l', 'pack'] as const;
export const unitSchema = z.enum(UNITS);
export type Unit = z.infer<typeof unitSchema>;

export interface ParsedQuantity {
  unit: Unit;
  amount: number;
}

const QUANTITY_PATTERN =
  /(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|l)\b/i;
const CONVERSION: Record<string, { unit: Unit; factor: number }> = {
  kg: { unit: 'kg', factor: 1 },
  g: { unit: 'g', factor: 1 },
  l: { unit: 'l', factor: 1 },
  ml: { unit: 'ml', factor: 1 },
  cl: { unit: 'ml', factor: 10 },
  dl: { unit: 'ml', factor: 100 },
};

/**
 * Parses the content of one package from texts like "450 g", "1,5 l" or
 * "4 x 125 g" (= 500 g). `null` if the text holds no recognizable amount.
 */
export function parseQuantity(text: string | undefined): ParsedQuantity | null {
  const match = text?.match(QUANTITY_PATTERN);
  if (!match) return null;
  const { unit, factor } = CONVERSION[match[3].toLowerCase()];
  const amount =
    Math.round(
      Number(match[1] ?? 1) *
        Number(match[2].replace(',', '.')) *
        factor *
        1000,
    ) / 1000;
  return amount > 0 ? { unit, amount } : null;
}
