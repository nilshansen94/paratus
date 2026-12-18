import { ExpiryDate } from '@paratus/shared';

/** Today's date in the device's local calendar as `YYYY-MM-DD`. */
export function localToday(now: Date = new Date()): ExpiryDate {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
