import {TestBed} from '@angular/core/testing';
import {GRAINS} from '../../../testing/fixtures';
import {
  buttonByText,
  host,
  isDisabled,
  settle,
  typeInto,
} from '../../../testing/dom';
import {provideViewTesting} from '../../../testing/providers';
import {ProductCategories} from './product-categories';
import {ProductCategoriesContainer} from './product-categories-container';

describe('ProductCategories', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({providers: provideViewTesting()});
  });

  async function setup() {
    const fixture = TestBed.createComponent(ProductCategories);
    fixture.componentRef.setInput('categories', [GRAINS]);
    await settle(fixture);
    return fixture;
  }

  it('lists the categories', async () => {
    const fixture = await setup();

    expect(host(fixture).querySelector('ion-item')?.textContent).toContain(
      'Grains',
    );
  });

  it('adds a category with a trimmed name', async () => {
    const fixture = await setup();
    const added = vi.fn();
    fixture.componentInstance.addCategory.subscribe(added);

    host(fixture).querySelector<HTMLElement>('ion-fab-button')?.click();
    await settle(fixture);
    expect(isDisabled(buttonByText(host(fixture), 'Add category'))).toBe(true);
    await typeInto(fixture, 'ion-input', '  Drinks ');
    buttonByText(host(fixture), 'Add category').click();

    expect(added).toHaveBeenCalledWith('Drinks');
  });

  it('asks for confirmation before deleting', async () => {
    const fixture = await setup();
    const deleted = vi.fn();
    fixture.componentInstance.deleteCategory.subscribe(deleted);

    host(fixture)
    .querySelector<HTMLElement>('ion-item ion-button[color="danger"]')
    ?.click();
    expect(deleted).not.toHaveBeenCalled();
    await settle(fixture);
    await new Promise((resolve) => setTimeout(resolve, 50));
    buttonByText(document.body, 'Delete category').click();

    expect(deleted).toHaveBeenCalledWith(GRAINS.id);
  });

  it('renders inside its container', async () => {
    const fixture = TestBed.createComponent(ProductCategoriesContainer);
    await settle(fixture);

    expect(host(fixture).querySelector('app-product-categories')).not.toBeNull();
  });
});
