import { z } from 'zod';
import { reminderLeadTimesSchema } from '../../domain/reminder';

/** `GET`/`PUT /api/v1/me/reminders`; `GET` returns the default until the user saved own lead times. */
export const reminderPreferencesSchema = z.object({
  leadTimesDays: reminderLeadTimesSchema,
});
export type ReminderPreferences = z.infer<typeof reminderPreferencesSchema>;
