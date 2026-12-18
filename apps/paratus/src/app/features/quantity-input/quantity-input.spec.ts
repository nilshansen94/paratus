import { TestBed } from '@angular/core/testing';
import { host, isDisabled, settle } from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { QuantityInput } from './quantity-input';

describe('QuantityInput', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  async function setup(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(QuantityInput);
    const changed = vi.fn();
    fixture.componentInstance.valueChange.subscribe(changed);
    fixture.componentRef.setInput('label', 'Quantity');
    fixture.componentRef.setInput('value', '2');
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await settle(fixture);
    const buttons = host(fixture).querySelectorAll<HTMLElement>('ion-button');
    return { fixture, changed, minus: buttons[0], plus: buttons[1] };
  }

  it('counts up and down', async () => {
    const { changed, minus, plus } = await setup();

    plus.click();
    minus.click();

    expect(changed.mock.calls).toEqual([['3'], ['1']]);
  });

  it('cannot go below the minimum or above the maximum', async () => {
    const low = await setup({ value: '1' });
    expect(isDisabled(low.minus)).toBe(true);

    const high = await setup({ value: '3', max: 3 });
    expect(isDisabled(high.plus)).toBe(true);
    expect(isDisabled(high.minus)).toBe(false);
  });

  it('starts at the minimum when the text is not a number', async () => {
    const { changed, plus } = await setup({ value: '' });

    plus.click();

    expect(changed).toHaveBeenCalledWith('1');
  });

  it('disables both buttons when disabled', async () => {
    const { minus, plus } = await setup({ disabled: true });

    expect(isDisabled(minus)).toBe(true);
    expect(isDisabled(plus)).toBe(true);
  });
});
