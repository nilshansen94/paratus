import { z } from 'zod';

export const MAX_REMINDER_LEAD_TIMES = 3;

/** Lead times in whole days before expiry; unique, at most three. */
export const reminderLeadTimesSchema = z
  .array(z.number().int().min(1))
  .max(MAX_REMINDER_LEAD_TIMES)
  .refine((days) => new Set(days).size === days.length, 'Duplicate lead time');
export type ReminderLeadTimes = z.infer<typeof reminderLeadTimesSchema>;
