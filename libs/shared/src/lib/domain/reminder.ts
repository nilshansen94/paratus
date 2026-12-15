import { z } from 'zod';
import { ExpiryDate, expiryDateSchema } from './expiry';

export const MAX_REMINDER_LEAD_TIMES = 3;
/** Local time of day of the bundled daily reminder. */
export const REMINDER_HOUR = 11;
/** Days ahead that are scheduled on the device (iOS keeps at most 64 pending notifications). */
export const REMINDER_HORIZON_DAYS = 60;
/** Used until the user saves own lead times. */
export const DEFAULT_REMINDER_LEAD_TIMES: readonly number[] = [7];

/** Lead times in whole days before expiry (0 = on the expiry day); unique, at most three. */
export const reminderLeadTimesSchema = z
  .array(z.number().int().min(0))
  .max(MAX_REMINDER_LEAD_TIMES)
  .refine((days) => new Set(days).size === days.length, 'Duplicate lead time');
export type ReminderLeadTimes = z.infer<typeof reminderLeadTimesSchema>;

export const reminderBatchSchema = z.object({
  productId: z.uuid(),
  expiryDate: expiryDateSchema,
});
export type ReminderBatch = z.infer<typeof reminderBatchSchema>;

export interface PlannedReminder {
  /** Day of the notification, `YYYY-MM-DD` in the device's local calendar. */
  date: ExpiryDate;
  /** Distinct products that expire on `date` plus one of the lead times. */
  productCount: number;
}

function addDays(date: ExpiryDate, days: number): ExpiryDate {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days))
    .toISOString()
    .slice(0, 10);
}

/**
 * Bundles all stock into at most one reminder per day for `today` up to `horizonDays` ahead.
 * Pass only batches that still hold stock.
 */
export function planReminders(
  batches: readonly ReminderBatch[],
  leadTimes: readonly number[],
  today: ExpiryDate,
  horizonDays: number = REMINDER_HORIZON_DAYS,
): PlannedReminder[] {
  const last = addDays(today, horizonDays);
  const products = new Map<ExpiryDate, Set<string>>();
  for (const batch of batches) {
    for (const lead of new Set(leadTimes)) {
      const date = addDays(batch.expiryDate, -lead);
      if (date < today || date > last) continue;
      const ids = products.get(date) ?? new Set<string>();
      ids.add(batch.productId);
      products.set(date, ids);
    }
  }
  return [...products]
    .map(([date, ids]) => ({ date, productCount: ids.size }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
