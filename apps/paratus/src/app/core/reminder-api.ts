import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  ReminderPreferences,
  reminderPreferencesSchema,
} from '@paratus/shared';
import { firstValueFrom } from 'rxjs';
import { API } from './api';

/** Typed client for the per-user reminder preferences. */
@Service()
export class ReminderApi {
  private readonly http = inject(HttpClient);

  async get(): Promise<ReminderPreferences> {
    const body = await firstValueFrom(
      this.http.get<unknown>(`${API}/me/reminders`),
    );
    return reminderPreferencesSchema.parse(body);
  }

  async save(preferences: ReminderPreferences): Promise<ReminderPreferences> {
    const body = await firstValueFrom(
      this.http.put<unknown>(`${API}/me/reminders`, preferences),
    );
    return reminderPreferencesSchema.parse(body);
  }
}
