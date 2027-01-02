import {ComponentFixture, TestBed} from '@angular/core/testing';
import {buttonByText, host, isDisabled, settle, typeInto,} from '../../../testing/dom';
import {provideViewTesting} from '../../../testing/providers';
import {Reminders} from './reminders';
import {RemindersContainer} from './reminders-container';

describe('Reminders', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  async function openForm(
    fixture: ComponentFixture<Reminders>,
  ): Promise<void> {
    host(fixture).querySelector<HTMLElement>('ion-fab-button')?.click();
    await settle(fixture);
  }

  it('adds lead times and saves them sorted ascending', async () => {
    const fixture = TestBed.createComponent(Reminders);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('leadTimesDays', [14]);
    await settle(fixture);

    await openForm(fixture);
    await typeInto(fixture, 'ion-input', '30');
    buttonByText(host(fixture), 'Add reminder').click();
    await settle(fixture);

    expect(saved).toHaveBeenCalledWith([14, 30]);
  });

  it('allows the expiry day itself (0 days)', async () => {
    const fixture = TestBed.createComponent(Reminders);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('leadTimesDays', [7]);
    await settle(fixture);

    await openForm(fixture);
    await typeInto(fixture, 'ion-input', '0');
    buttonByText(host(fixture), 'Add reminder').click();
    await settle(fixture);

    expect(host(fixture).textContent).toContain('On the expiry day');
    expect(saved).toHaveBeenCalledWith([0, 7]);
  });

  it('shows the form only after pressing the plus button', async () => {
    const fixture = TestBed.createComponent(Reminders);
    await settle(fixture);
    expect(host(fixture).querySelector('ion-input')).toBeNull();

    await openForm(fixture);
    expect(host(fixture).querySelector('ion-input')).not.toBeNull();
  });

  it('hints at blocked notifications', async () => {
    const fixture = TestBed.createComponent(Reminders);
    fixture.componentRef.setInput('permissionDenied', true);
    await settle(fixture);

    expect(host(fixture).textContent).toContain('Notifications are blocked');
  });

  it('allows at most three lead times', async () => {
    const fixture = TestBed.createComponent(Reminders);
    fixture.componentRef.setInput('leadTimesDays', [30, 14, 7]);
    await settle(fixture);

    expect(
      isDisabled(host(fixture).querySelector<HTMLElement>('ion-fab-button')!),
    ).toBe(true);
    expect(host(fixture).textContent).toContain('up to 3 reminders');
  });

  it('rejects duplicates and negative values', async () => {
    const fixture = TestBed.createComponent(Reminders);
    fixture.componentRef.setInput('leadTimesDays', [14]);
    await settle(fixture);

    await openForm(fixture);
    await typeInto(fixture, 'ion-input', '14');
    expect(isDisabled(buttonByText(host(fixture), 'Add reminder'))).toBe(true);
    await typeInto(fixture, 'ion-input', '-1');
    expect(isDisabled(buttonByText(host(fixture), 'Add reminder'))).toBe(true);
  });

  it('disables removing while a reminder is being added', async () => {
    const fixture = TestBed.createComponent(Reminders);
    fixture.componentRef.setInput('leadTimesDays', [14]);
    await settle(fixture);
    const remove = host(fixture).querySelector<HTMLElement>(
      'ion-item ion-button',
    )!;
    expect(isDisabled(remove)).toBe(false);

    await openForm(fixture);
    expect(isDisabled(remove)).toBe(true);
  });

  it('removes a lead time', async () => {
    const fixture = TestBed.createComponent(Reminders);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('leadTimesDays', [14, 30]);
    await settle(fixture);

    const removeButtons = Array.from(
      host(fixture).querySelectorAll<HTMLElement>('ion-item ion-button'),
    );
    removeButtons[0].click();
    await settle(fixture);

    expect(saved).toHaveBeenCalledWith([30]);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(RemindersContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-reminders')).not.toBeNull();
  });
});
