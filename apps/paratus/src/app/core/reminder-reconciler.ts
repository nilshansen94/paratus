import { effect, inject, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { planReminders } from '@paratus/shared';
import { debounceTime, filter, fromEvent, merge } from 'rxjs';
import { LocalReminderScheduler } from './local-reminder-scheduler';
import { localToday } from './local-today';
import { ReminderApi } from './reminder-api';
import { SessionService } from './session-service';
import { StockApi } from './stock-api';

const DEBOUNCE_MS = 1000;

/**
 * Keeps the device's scheduled reminders in line with stock, the user's lead times and the UI language.
 * Runs on sign-in, when the app returns to the foreground and after stock or preference changes.
 * Instantiate once at app start.
 */
@Service()
export class ReminderReconciler {
  private readonly session = inject(SessionService);
  private readonly stock = inject(StockApi);
  private readonly api = inject(ReminderApi);
  private readonly scheduler = inject(LocalReminderScheduler);
  private running = false;
  private again = false;

  constructor() {
    effect(() => {
      if (!this.session.signedIn()) {
        void this.scheduler.cancelAll().catch(() => undefined);
      } else if (this.session.hasHousehold()) {
        void this.reconcile();
      }
    });
    merge(
      this.stock.changed$,
      inject(TranslateService).onLangChange,
      fromEvent(document, 'visibilitychange').pipe(
        filter(() => document.visibilityState === 'visible'),
      ),
    )
      .pipe(debounceTime(DEBOUNCE_MS), takeUntilDestroyed())
      .subscribe(() => void this.reconcile());
  }

  /** Recomputes and replaces the pending notifications; concurrent calls are coalesced. */
  async reconcile(): Promise<void> {
    if (this.running) {
      this.again = true;
      return;
    }
    this.running = true;
    try {
      do {
        this.again = false;
        await this.run();
      } while (this.again);
    } catch {
      // Reminders are best effort; the next trigger tries again.
    } finally {
      this.running = false;
    }
  }

  private async run(): Promise<void> {
    if (!this.session.signedIn() || !this.session.hasHousehold()) return;
    if ((await this.scheduler.permission()) === 'unsupported') return;
    const [batches, preferences] = await Promise.all([
      this.stock.listBatches(),
      this.api.get(),
    ]);
    const plan = planReminders(
      batches.filter((batch) => batch.quantity > 0),
      preferences.leadTimesDays,
      localToday(),
    );
    if (plan.length > 0 && (await this.scheduler.permission()) === 'prompt') {
      await this.scheduler.requestPermission();
    }
    await this.scheduler.replaceAll(plan);
  }
}
