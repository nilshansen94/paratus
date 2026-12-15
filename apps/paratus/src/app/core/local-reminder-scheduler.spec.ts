import { localToday } from './local-today';
import { reminderId, reminderTime } from './local-reminder-scheduler';

describe('reminder scheduling helpers', () => {
  it('derives a stable, distinct id per day', () => {
    expect(reminderId('2026-01-02')).toBe(reminderId('2026-01-02'));
    expect(reminderId('2026-01-02')).toBe(reminderId('2026-01-01') + 1);
  });

  it('schedules at 11:00 local time', () => {
    const time = reminderTime('2026-03-08');
    expect([time.getFullYear(), time.getMonth(), time.getDate()]).toEqual([
      2026, 2, 8,
    ]);
    expect([time.getHours(), time.getMinutes()]).toEqual([11, 0]);
  });

  it('formats the local date', () => {
    expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
