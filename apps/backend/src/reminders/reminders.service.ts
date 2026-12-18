import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import {
  DEFAULT_REMINDER_LEAD_TIMES,
  ReminderPreferences,
} from '@paratus/shared';
import { DataSource } from 'typeorm';

@Injectable()
export class RemindersService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async get(userId: string): Promise<ReminderPreferences> {
    const rows: { reminder_lead_times: number[] | null }[] =
      await this.dataSource.query(
        `SELECT reminder_lead_times FROM users WHERE id = $1`,
        [userId],
      );
    const saved = rows[0]?.reminder_lead_times ?? null;
    return {
      leadTimesDays: [...(saved ?? DEFAULT_REMINDER_LEAD_TIMES)].sort(
        (a, b) => a - b,
      ),
    };
  }

  async save(
    userId: string,
    preferences: ReminderPreferences,
  ): Promise<ReminderPreferences> {
    await this.dataSource.query(
      `UPDATE users SET reminder_lead_times = $2 WHERE id = $1`,
      [userId, preferences.leadTimesDays],
    );
    return this.get(userId);
  }
}
