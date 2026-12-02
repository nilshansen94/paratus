import { z } from 'zod';

export const EXPIRY_STATUSES = [
  'expired',
  'expiring-soon',
  'long-lasting',
] as const;
export const expiryStatusSchema = z.enum(EXPIRY_STATUSES);
export type ExpiryStatus = z.infer<typeof expiryStatusSchema>;

/** Calendar date as `YYYY-MM-DD`; never a timestamp. */
export const expiryDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, 'Invalid calendar date');
export type ExpiryDate = z.infer<typeof expiryDateSchema>;

export const EXPIRING_SOON_MONTHS = 1;

/** Classifies an expiry date relative to `today` (both `YYYY-MM-DD`). */
export function getExpiryStatus(
  expiryDate: ExpiryDate,
  today: ExpiryDate,
): ExpiryStatus {
  if (expiryDate < today) return 'expired';
  const [year, month, day] = today.split('-').map(Number);
  const limit = new Date(Date.UTC(year, month - 1 + EXPIRING_SOON_MONTHS, day));
  // Clamp overflow (e.g. Jan 31 + 1 month) to the last day of the target month.
  if (limit.getUTCDate() !== day) limit.setUTCDate(0);
  return expiryDate <= limit.toISOString().slice(0, 10)
    ? 'expiring-soon'
    : 'long-lasting';
}
