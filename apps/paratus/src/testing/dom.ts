import { ComponentFixture } from '@angular/core/testing';

export async function settle(
  fixture: ComponentFixture<unknown>,
): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

export function host(fixture: ComponentFixture<unknown>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

export function buttonByText(root: HTMLElement, text: string): HTMLElement {
  const button = Array.from(
    root.querySelectorAll<HTMLElement>('ion-button'),
  ).find((element) => element.textContent?.includes(text));
  if (!button) {
    throw new Error(`No button containing "${text}"`);
  }
  return button;
}

export function isDisabled(element: HTMLElement): boolean {
  return 'disabled' in element && element.disabled === true;
}

/** Simulates user input on an `ion-input`, `ion-searchbar` and similar. */
export async function typeInto(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
  index = 0,
): Promise<void> {
  const element = host(fixture).querySelectorAll(selector)[index];
  element.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
  await settle(fixture);
}

/** Simulates a selection change on `ion-select`, `ion-radio-group`, `ion-segment`. */
export async function choose(
  fixture: ComponentFixture<unknown>,
  selector: string,
  value: string,
  index = 0,
): Promise<void> {
  const element = host(fixture).querySelectorAll(selector)[index];
  element.dispatchEvent(new CustomEvent('ionChange', { detail: { value } }));
  await settle(fixture);
}
