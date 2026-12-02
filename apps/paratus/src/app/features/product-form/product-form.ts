import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonContent,
  IonInput,
  IonNote,
  IonRadio,
  IonRadioGroup,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  Product,
  ProductScope,
  productScopeSchema,
  Unit,
  UNITS,
  unitSchema,
} from '@paratus/shared';
import { selectedOf, textOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';

export type ProductFormValue = Omit<Product, 'id' | 'source'>;

@Component({
  selector: 'app-product-form',
  imports: [
    IonButton,
    IonContent,
    IonInput,
    IonNote,
    IonRadio,
    IonRadioGroup,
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
  /** Existing product to correct; `null` creates a new manual product. */
  readonly product = input<Product | null>(null);
  /** Scanned barcode used to prefill a new product. */
  readonly barcode = input<string | null>(null);
  readonly isAdmin = input(false);
  readonly loading = input(false);

  readonly save = output<ProductFormValue>();
  readonly cancelled = output<void>();
  /** Only offered to admins when correcting an existing product. */
  readonly deleteProduct = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly units = UNITS;
  protected readonly scopes = productScopeSchema.options;
  protected readonly name = linkedSignal(() => this.product()?.name ?? '');
  protected readonly unit = linkedSignal<Unit | null>(
    () => this.product()?.unit ?? null,
  );
  protected readonly category = linkedSignal(
    () => this.product()?.category ?? '',
  );
  protected readonly scope = linkedSignal<ProductScope>(
    () => this.product()?.scope ?? 'global',
  );

  protected readonly confirmingDelete = signal(false);
  protected readonly isCorrection = computed(() => this.product() !== null);
  /** Only admins may correct existing product data. */
  protected readonly readOnly = computed(
    () => this.isCorrection() && !this.isAdmin(),
  );
  protected readonly canSave = computed(
    () =>
      !this.readOnly() &&
      !this.loading() &&
      this.name().trim().length > 0 &&
      this.unit() !== null,
  );

  protected confirmDelete(): void {
    this.confirmingDelete.set(false);
    this.deleteProduct.emit();
  }

  protected setUnit(value: string): void {
    const parsed = unitSchema.safeParse(value);
    this.unit.set(parsed.success ? parsed.data : null);
  }

  protected setScope(value: string): void {
    const parsed = productScopeSchema.safeParse(value);
    if (parsed.success) {
      this.scope.set(parsed.data);
    }
  }

  protected submit(): void {
    const unit = this.unit();
    if (!this.canSave() || unit === null) {
      return;
    }
    const category = this.category().trim();
    const barcode = this.product()?.barcode ?? this.barcode() ?? undefined;
    this.save.emit({
      name: this.name().trim(),
      unit,
      scope: this.scope(),
      ...(category ? { category } : {}),
      ...(barcode ? { barcode } : {}),
    });
  }
}
