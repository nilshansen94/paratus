import { TestBed } from '@angular/core/testing';
import {
  OFF_MAX_REQUESTS,
  OFF_WINDOW_MS,
  OffRateLimiter,
} from './off-rate-limiter';

describe('OffRateLimiter', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  const create = () => TestBed.inject(OffRateLimiter);

  it('never starts more than 15 requests per minute', async () => {
    const limiter = create();
    const starts: number[] = [];
    const begin = Date.now();
    const runs = Array.from({ length: OFF_MAX_REQUESTS + 1 }, () =>
      limiter.run(async () => starts.push(Date.now() - begin)),
    );

    await vi.advanceTimersByTimeAsync(1000);
    expect(starts).toHaveLength(OFF_MAX_REQUESTS);
    expect(limiter.waitSeconds()).toBeGreaterThan(0);

    await vi.advanceTimersByTimeAsync(OFF_WINDOW_MS);
    await Promise.all(runs);
    expect(starts).toHaveLength(OFF_MAX_REQUESTS + 1);
    expect(starts[OFF_MAX_REQUESTS]).toBeGreaterThanOrEqual(OFF_WINDOW_MS);
    expect(limiter.waitSeconds()).toBe(0);
  });

  it('counts failed requests', async () => {
    const limiter = create();
    for (let i = 0; i < OFF_MAX_REQUESTS; i++) {
      await limiter.run(() => Promise.reject(new Error('boom'))).catch(() => 0);
    }
    const next = vi.fn(async () => 'ok');
    const pending = limiter.run(next);

    await vi.advanceTimersByTimeAsync(OFF_WINDOW_MS - 1000);
    expect(next).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    await expect(pending).resolves.toBe('ok');
  });

  it('keeps the window across app restarts', async () => {
    const first = create();
    for (let i = 0; i < OFF_MAX_REQUESTS; i++) {
      await first.run(async () => 0);
    }
    TestBed.resetTestingModule();
    const restarted = create();
    const next = vi.fn(async () => 0);
    const pending = restarted.run(next);

    await vi.advanceTimersByTimeAsync(OFF_WINDOW_MS - 1000);
    expect(next).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    await pending;
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('additionally pauses for a requested block', async () => {
    const limiter = create();
    limiter.blockFor(5000);
    const next = vi.fn(async () => 0);
    const pending = limiter.run(next);

    await vi.advanceTimersByTimeAsync(4000);
    expect(next).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1500);
    await pending;
    expect(next).toHaveBeenCalledTimes(1);
  });
});
