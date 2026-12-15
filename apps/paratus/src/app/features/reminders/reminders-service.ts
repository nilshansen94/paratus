import { inject, Service, signal } from '@angular/core';
import { DEFAULT_REMINDER_LEAD_TIMES } from '@paratus/shared';
import { errorKeyOf } from '../../core/api';
import {
  LocalReminderScheduler,
  ReminderPermission,
} from '../../core/local-reminder-scheduler';
import { ReminderApi } from '../../core/reminder-api';
import { ReminderReconciler } from '../../core/reminder-reconciler';

@Service()
export class RemindersService {
  private readonly api = inject(ReminderApi);
  private readonly scheduler = inject(LocalReminderScheduler);
  private readonly reconciler = inject(ReminderReconciler);

  private readonly leadTimesState = signal<number[]>([
    ...DEFAULT_REMINDER_LEAD_TIMES,
  ]);
  private readonly permissionState = signal<ReminderPermission>('unsupported');
  private readonly loadingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly leadTimesDays = this.leadTimesState.asReadonly();
  /** `denied` means the user has to enable notifications in the system settings. */
  readonly permission = this.permissionState.asReadonly();
  readonly loading = this.loadingState.asReadonly();
  /** Translation key of the last error, `null` if none. */
  readonly error = this.errorState.asReadonly();

  load(): Promise<boolean> {
    return this.run(async () => {
      this.leadTimesState.set((await this.api.get()).leadTimesDays);
      this.permissionState.set(await this.scheduler.permission());
    });
  }

  /** Saves the lead times and reschedules the notifications on this device. */
  save(leadTimesDays: number[]): Promise<boolean> {
    return this.run(async () => {
      this.leadTimesState.set(
        (await this.api.save({ leadTimesDays })).leadTimesDays,
      );
      if ((await this.scheduler.permission()) === 'prompt') {
        await this.scheduler.requestPermission();
      }
      await this.reconciler.reconcile();
      this.permissionState.set(await this.scheduler.permission());
    });
  }

  private async run(action: () => Promise<void>): Promise<boolean> {
    this.errorState.set(null);
    this.loadingState.set(true);
    try {
      await action();
      return true;
    } catch (error) {
      this.errorState.set(errorKeyOf(error));
      return false;
    } finally {
      this.loadingState.set(false);
    }
  }
}
