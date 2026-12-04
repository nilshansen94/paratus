interface ValueEvent<T> {
  detail: { value?: T | null };
}

/** Reads the text of an `ion-input` event as a string. */
export function textOf(event: ValueEvent<string | number>): string {
  return String(event.detail.value ?? '');
}

/** Reads the value of an `ion-select`/`ion-radio-group` event as a string. */
export function selectedOf(event: ValueEvent<unknown>): string {
  const value = event.detail.value;
  return typeof value === 'string' ? value : '';
}

/** Reads the date part (`YYYY-MM-DD`) of an `ion-datetime` event; `''` if nothing is selected. */
export function dateOf(event: ValueEvent<string | string[]>): string {
  const value = event.detail.value;
  return typeof value === 'string' ? value.slice(0, 10) : '';
}
