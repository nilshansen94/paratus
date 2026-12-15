import { inject, Service } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { TranslateService } from '@ngx-translate/core';
import { PlannedReminder, REMINDER_HOUR } from '@paratus/shared';

export type ReminderPermission =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported';

const CHANNEL_ID = 'expiry-reminders';
const DAY_MS = 24 * 60 * 60 * 1000;

/** Notification id of a day; stable so a day is never scheduled twice. */
export function reminderId(date: string): number {
  const [year, month, day] = date.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS) + 1;
}

/** Local time of the reminder on `date` (`YYYY-MM-DD`). */
export function reminderTime(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, REMINDER_HOUR, 0, 0, 0);
}

/**
 * Hands bundled expiry reminders to the operating system, which fires them at about 11:00
 * even if the app is not running. Does nothing in the browser.
 */
@Service()
export class LocalReminderScheduler {
  private readonly translate = inject(TranslateService);
  private readonly native = Capacitor.isNativePlatform();

  async permission(): Promise<ReminderPermission> {
    if (!this.native) return 'unsupported';
    const { display } = await LocalNotifications.checkPermissions();
    return display === 'granted' || display === 'denied' ? display : 'prompt';
  }

  async requestPermission(): Promise<ReminderPermission> {
    if (!this.native) return 'unsupported';
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted' ? 'granted' : 'denied';
  }

  /** Replaces all pending reminders with `reminders`; past times are skipped. */
  async replaceAll(reminders: readonly PlannedReminder[]): Promise<void> {
    if (!this.native) return;
    await this.cancelAll();
    const now = Date.now();
    const upcoming = reminders.filter(
      (r) => reminderTime(r.date).getTime() > now,
    );
    if (upcoming.length === 0 || (await this.permission()) !== 'granted')
      return;
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: this.translate.instant('reminders.channelName'),
      importance: 3,
    });
    await LocalNotifications.schedule({
      notifications: upcoming.map((reminder) => ({
        id: reminderId(reminder.date),
        channelId: CHANNEL_ID,
        title: this.translate.instant('reminders.notificationTitle'),
        body: this.translate.instant(
          reminder.productCount === 1
            ? 'reminders.notificationBodyOne'
            : 'reminders.notificationBodyMany',
          { count: reminder.productCount },
        ),
        schedule: { at: reminderTime(reminder.date), allowWhileIdle: true },
      })),
    });
  }

  async cancelAll(): Promise<void> {
    if (!this.native) return;
    const { notifications } = await LocalNotifications.getPending();
    if (notifications.length > 0) {
      await LocalNotifications.cancel({ notifications });
    }
  }
}
