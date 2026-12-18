import { TestBed } from '@angular/core/testing';
import {
  buttonByText,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { Scan } from './scan';
import { ScanContainer } from './scan-container';

describe('Scan', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('requests a camera scan', async () => {
    const fixture = TestBed.createComponent(Scan);
    const requested = vi.fn();
    fixture.componentInstance.scanRequested.subscribe(requested);
    await settle(fixture);

    buttonByText(host(fixture), 'Scan barcode').click();

    expect(requested).toHaveBeenCalledTimes(1);
  });

  it('shows the rate limit hint with the remaining seconds while waiting', async () => {
    const fixture = TestBed.createComponent(Scan);
    await settle(fixture);
    expect(host(fixture).textContent).not.toContain('15 scans per minute');

    fixture.componentRef.setInput('loading', true);
    fixture.componentRef.setInput('waitSeconds', 23);
    await settle(fixture);

    expect(host(fixture).textContent).toContain(
      'No more than 15 scans per minute. Please wait … 23 s left',
    );
    expect(isDisabled(buttonByText(host(fixture), 'Scan barcode'))).toBe(true);
  });

  it('emits a manually entered barcode', async () => {
    const fixture = TestBed.createComponent(Scan);
    const entered = vi.fn();
    fixture.componentInstance.barcodeEntered.subscribe(entered);
    await settle(fixture);

    expect(isDisabled(buttonByText(host(fixture), 'Look up'))).toBe(true);
    await typeInto(fixture, 'ion-input', ' 4001234567890 ');
    buttonByText(host(fixture), 'Look up').click();

    expect(entered).toHaveBeenCalledWith('4001234567890');
  });

  it('offers products without barcode only when adding', async () => {
    const fixture = TestBed.createComponent(Scan);
    await settle(fixture);
    expect(host(fixture).textContent).toContain('Add product without barcode');

    fixture.componentRef.setInput('mode', 'remove');
    await settle(fixture);
    expect(host(fixture).textContent).not.toContain(
      'Add product without barcode',
    );
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(ScanContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-scan')).not.toBeNull();
  });
});
