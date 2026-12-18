import { MigrationInterface, QueryRunner } from 'typeorm';

/** Per-user reminder lead times in days; NULL means the default has not been changed. */
export class ReminderPreferences1764400000000 implements MigrationInterface {
  name = 'ReminderPreferences1764400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE users ADD COLUMN reminder_lead_times integer[]`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE users DROP COLUMN reminder_lead_times`,
    );
  }
}
