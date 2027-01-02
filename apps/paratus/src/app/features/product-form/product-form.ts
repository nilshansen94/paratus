import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { IonButton, IonContent, IonIcon, IonInput, IonNote, IonSelect, IonSelectOption, IonSpinner } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { amountSchema, Product, ProductCategory, Unit, UNITS, unitSchema } from '@paratus/shared';
import { CategoryChoice, CategoryPicker } from '../category-picker/category-picker';
import { selectedOf, textOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';
import { addIcons } from 'ionicons';
import { trash } from 'ionicons/icons';

/**
 * Manual products are always household-private, so the form has no scope. The
 * category is the household's own (see `category-picker`), not the Open Food
 * Facts one.
 */
export type ProductFormValue = Omit<
  Product,
  'id' | 'source' | 'scope' | 'category'
> & { categoryChoice: CategoryChoice };

@Component({
  selector: 'app-product-form',
  imports: [
    CategoryPicker,
    IonButton,
    IonContent,
    IonIcon,
    IonInput,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './product-form.html',
  styleUrl: './product-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductForm {
  constructor() {
    addIcons({ trash });
  }

  /** Existing product to correct; `null` creates a new manual product. */
  readonly product = input<Product | null>(null);
  /** Scanned barcode used to prefill a new product. */
  readonly barcode = input<string | null>(null);
  readonly categories = input<ProductCategory[]>([]);
  /** Current category of an existing product. */
  readonly categoryId = input<string | null>(null);
  readonly isAdmin = input(false);
  readonly loading = input(false);

  readonly save = output<ProductFormValue>();
  readonly cancelled = output<void>();
  /** Only offered to admins when correcting an existing product. */
  readonly deleteProduct = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly units = UNITS;
  protected readonly name = linkedSignal(() => this.product()?.name ?? '');
  protected readonly unit = linkedSignal<Unit | null>(
    () => this.product()?.unit ?? null,
  );
  protected readonly amount = linkedSignal(
    () => this.product()?.amount?.toString() ?? '',
  );
  protected readonly needsAmount = computed(
    () => this.unit() !== null && this.unit() !== 'pack',
  );
  protected readonly categoryChoice = linkedSignal<CategoryChoice>(() => {
    this.categories();
    return {
      categoryId: this.categoryId(),
      newName: null,
    };
  });

  protected readonly confirmingDelete = signal(false);
  protected readonly isCorrection = computed(() => this.product() !== null);
  /** Only admins may correct existing product data; every member may set the category. */
  protected readonly readOnly = computed(
    () => this.isCorrection() && !this.isAdmin(),
  );
  protected readonly canSave = computed(
    () =>
      !this.loading() &&
      this.name().trim().length > 0 &&
      this.unit() !== null &&
      (this.readOnly() ||
        !this.needsAmount() ||
        this.parsedAmount() !== null) &&
      this.categoryChoice().newName !== '',
  );

  private parsedAmount(): number | null {
    const parsed = amountSchema.safeParse(
      Number(this.amount().trim().replace(',', '.')),
    );
    return this.amount().trim() !== '' && parsed.success ? parsed.data : null;
  }

  protected confirmDelete(): void {
    this.confirmingDelete.set(false);
    this.deleteProduct.emit();
  }

  protected setUnit(value: string): void {
    const parsed = unitSchema.safeParse(value);
    this.unit.set(parsed.success ? parsed.data : null);
  }

  protected submit(): void {
    const unit = this.unit();
    if (!this.canSave() || unit === null) {
      return;
    }
    const barcode = this.product()?.barcode ?? this.barcode() ?? undefined;
    this.save.emit({
      name: this.name().trim(),
      unit,
      ...(this.needsAmount()
        ? { amount: this.parsedAmount() ?? undefined }
        : {}),
      categoryChoice: this.categoryChoice(),
      ...(barcode ? { barcode } : {}),
    });
  }
}
