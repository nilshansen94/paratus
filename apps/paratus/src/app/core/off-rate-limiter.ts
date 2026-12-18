import { computed, Service, signal } from '@angular/core';

/** Open Food Facts allows 15 product lookups per minute and IP address. */
export const OFF_MAX_REQUESTS = 15;
export const OFF_WINDOW_MS = 60_000;
const STORAGE_KEY = 'paratus.offRequests';
const TICK_MS = 250;

interface StoredState {
  timestamps: number[];
  blockedUntil: number;
}

/**
 * Hard client-side cap of {@link OFF_MAX_REQUESTS} Open Food Facts requests per
 * {@link OFF_WINDOW_MS}. Every started request counts, whatever its outcome.
 * The state survives app restarts. Calls are serialized so concurrent callers
 * can never exceed the cap.
 */
@Service()
export class OffRateLimiter {
  private state = this.load();
  private queue: Promise<unknown> = Promise.resolve();
  private readonly waitMs = signal(0);

  /** Seconds the current caller still has to wait; 0 when not waiting. */
  readonly waitSeconds = computed(() => Math.ceil(this.waitMs() / 1000));

  /** Waits for a free slot, counts it, then runs the request. */
  run<T>(request: () => Promise<T>): Promise<T> {
    const result = this.queue.then(async () => {
      await this.waitForSlot();
      this.record();
      return request();
    });
    this.queue = result.catch(() => undefined);
    return result;
  }

  /** Honors a server-requested pause (HTTP 429 `Retry-After`) on top of the window. */
  blockFor(milliseconds: number): void {
    this.state.blockedUntil = Math.max(
      this.state.blockedUntil,
      Date.now() + milliseconds,
    );
    this.save();
  }

  private async waitForSlot(): Promise<void> {
    try {
      for (let wait = this.remainingWaitMs(); wait > 0; ) {
        this.waitMs.set(wait);
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(wait, TICK_MS)),
        );
        wait = this.remainingWaitMs();
      }
    } finally {
      this.waitMs.set(0);
    }
  }

  private remainingWaitMs(): number {
    const now = Date.now();
    // Timestamps from the future (clock changes) would block indefinitely.
    this.state.timestamps = this.state.timestamps.filter(
      (timestamp) => timestamp <= now && now - timestamp < OFF_WINDOW_MS,
    );
    const windowWait =
      this.state.timestamps.length >= OFF_MAX_REQUESTS
        ? this.state.timestamps[0] + OFF_WINDOW_MS - now
        : 0;
    return Math.max(windowWait, this.state.blockedUntil - now, 0);
  }

  private record(): void {
    this.state.timestamps.push(Date.now());
    this.save();
  }

  private load(): StoredState {
    try {
      const parsed: unknown = JSON.parse(
        localStorage.getItem(STORAGE_KEY) ?? 'null',
      );
      if (parsed && typeof parsed === 'object') {
        const { timestamps, blockedUntil } = parsed as Partial<StoredState>;
        return {
          timestamps: Array.isArray(timestamps)
            ? timestamps.filter((value) => typeof value === 'number')
            : [],
          blockedUntil: typeof blockedUntil === 'number' ? blockedUntil : 0,
        };
      }
    } catch {
      // Corrupt storage starts with an empty window.
    }
    return { timestamps: [], blockedUntil: 0 };
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // The in-memory window still enforces the cap.
    }
  }
}
