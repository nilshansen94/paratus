import { TestBed } from '@angular/core/testing';
import { GRAINS, PEAS, RICE } from '../../../testing/fixtures';
import {
  buttonByText,
  choose,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import { provideViewTesting } from '../../../testing/providers';
import { ProductForm } from './product-form';
import { ProductFormContainer } from './product-form-container';

describe('ProductForm', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideViewTesting() });
  });

  it('requires name, unit and (except for packs) amount; category and barcode are optional', async () => {
    const fixture = TestBed.createComponent(ProductForm);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    await settle(fixture);
    expect(isDisabled(buttonByText(host(fixture), 'Save'))).toBe(true);

    await typeInto(fixture, 'ion-input', 'Oat Milk', 0);
    await choose(fixture, 'ion-select', 'l');
    expect(isDisabled(buttonByText(host(fixture), 'Save'))).toBe(true);
    await typeInto(fixture, 'ion-input', '1,5', 1);
    buttonByText(host(fixture), 'Save').click();

    expect(saved).toHaveBeenCalledWith({
      name: 'Oat Milk',
      unit: 'l',
      amount: 1.5,
      categoryChoice: {categoryId: null, newName: null},
    });
  });

  it('adds the scanned barcode and offers no visibility choice', async () => {
    const fixture = TestBed.createComponent(ProductForm);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('barcode', '4001234567890');
    await settle(fixture);

    await typeInto(fixture, 'ion-input', 'Jam', 0);
    await choose(fixture, 'ion-select', 'pack');
    expect(host(fixture).querySelector('ion-radio-group')).toBeNull();
    buttonByText(host(fixture), 'Save').click();

    expect(saved).toHaveBeenCalledWith({
      name: 'Jam',
      unit: 'pack',
      barcode: '4001234567890',
      categoryChoice: { categoryId: null, newName: null },
    });
  });

  it('prefills the form from the product to correct', async () => {
    const fixture = TestBed.createComponent(ProductForm);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    fixture.componentRef.setInput('product', PEAS);
    fixture.componentRef.setInput('isAdmin', true);
    await settle(fixture);

    buttonByText(host(fixture), 'Save').click();

    expect(saved).toHaveBeenCalledWith({
      name: 'Frozen Peas',
      unit: 'pack',
      categoryChoice: { categoryId: null, newName: null },
    });
  });

  it('lets members only set the category of an existing product', async () => {
    const fixture = TestBed.createComponent(ProductForm);
    fixture.componentRef.setInput('product', RICE);
    fixture.componentRef.setInput('isAdmin', false);
    fixture.componentRef.setInput('categories', [GRAINS]);
    await settle(fixture);
    expect(host(fixture).textContent).toContain('Only household admins');

    await choose(fixture, 'ion-select', GRAINS.id, 1);
    expect(isDisabled(buttonByText(host(fixture), 'Save'))).toBe(false);
  });

  it('asks for a name when a new category is chosen', async () => {
    const fixture = TestBed.createComponent(ProductForm);
    fixture.componentRef.setInput('product', PEAS);
    fixture.componentRef.setInput('isAdmin', true);
    const saved = vi.fn();
    fixture.componentInstance.save.subscribe(saved);
    await settle(fixture);

    await choose(fixture, 'ion-select', '__new__', 1);
    expect(isDisabled(buttonByText(host(fixture), 'Save'))).toBe(true);
    await typeInto(fixture, 'ion-input', 'Vegetables', 1);
    buttonByText(host(fixture), 'Save').click();

    expect(saved).toHaveBeenCalledWith({
      name: 'Frozen Peas',
      unit: 'pack',
      categoryChoice: { categoryId: null, newName: 'Vegetables' },
    });
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(ProductFormContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-product-form')).not.toBeNull();
  });
});
