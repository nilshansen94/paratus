import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { IonInput, IonSelect, IonSelectOption } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { ProductCategory } from '@paratus/shared';
import { selectedOf, textOf } from '../ionic-events';

/**
 * Chosen category: an existing one, none, or a new one to be created. A
 * `newName` of `''` means "new" was picked but no name has been typed yet.
 */
export interface CategoryChoice {
  categoryId: string | null;
  newName: string | null;
}

const NONE = '';
const NEW = '__new__';

@Component({
  selector: 'app-category-picker',
  imports: [IonInput, IonSelect, IonSelectOption, TranslatePipe],
  template: `
    <ion-select
      [label]="label() | translate"
      labelPlacement="stacked"
      fill="outline"
      interface="popover"
      [disabled]="disabled()"
      [value]="selection()"
      (ionChange)="select(selectedOf($event))"
    >
      <ion-select-option [value]="none">
        {{ 'categoryPicker.none' | translate }}
      </ion-select-option>
      @for (category of categories(); track category.id) {
        <ion-select-option [value]="category.id">
          {{ category.name }}
        </ion-select-option>
      }
      <ion-select-option [value]="newValue">
        {{ 'categoryPicker.new' | translate }}
      </ion-select-option>
    </ion-select>
    @if (creating()) {
      <ion-input
        [label]="'categoryPicker.newName' | translate"
        labelPlacement="stacked"
        fill="outline"
        [value]="newName()"
        (ionInput)="setNewName(textOf($event))"
      />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryPicker {
  readonly categories = input<ProductCategory[]>([]);
  /** Currently assigned category. */
  readonly categoryId = input<string | null>(null);
  /** Translation key of the label. */
  readonly label = input('categoryPicker.label');
  readonly disabled = input(false);

  readonly choice = output<CategoryChoice>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly none = NONE;
  protected readonly newValue = NEW;
  // Reset whenever the form is (re)loaded, i.e. a new categories list arrives.
  protected readonly selection = linkedSignal(() => {
    this.categories();
    return this.categoryId() ?? NONE;
  });
  protected readonly newName = linkedSignal(() => {
    this.categories();
    return '';
  });
  protected readonly creating = computed(() => this.selection() === NEW);

  protected select(value: string): void {
    this.selection.set(value);
    if (value === NEW) {
      this.choice.emit({categoryId: null, newName: this.newName().trim()});
    } else {
      this.choice.emit({
        categoryId: value === NONE ? null : value,
        newName: null,
      });
    }
  }

  protected setNewName(value: string): void {
    this.newName.set(value);
    this.choice.emit({categoryId: null, newName: value.trim()});
  }
}
