import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonFab,
  IonFabButton,
  IonFabList,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonThumbnail,
  IonToolbar,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  CategoryTotal,
  categoryTotal,
  EXPIRY_STATUSES,
  ExpiryStatus,
  ProductCategory,
  ProductStockSummary,
  StockBatchDetail,
  StorageLocation,
  summarizeStockByProduct,
} from '@paratus/shared';
import { addIcons } from 'ionicons';
import {
  add,
  checkboxOutline,
  checkmark,
  chevronBack,
  close,
  folder,
  funnel,
  imageOutline,
  location,
  remove,
  scan,
  swapVertical,
} from 'ionicons/icons';
import {
  CategoryChoice,
  CategoryPicker,
} from '../category-picker/category-picker';
import { selectedOf, textOf } from '../ionic-events';
import { ScanMode } from '../scan/scan';

export type StockSort = 'expiry' | 'name';
export type StockFilter = 'all' | ExpiryStatus;

export interface CategoryFolder {
  category: ProductCategory;
  productIds: string[];
  /** Worst status among the products of the folder; `null` if none holds stock. */
  status: ExpiryStatus | null;
  /** `null` if no total can be calculated. */
  total: CategoryTotal | null;
}

export interface AssignCategoryValue {
  productIds: string[];
  choice: CategoryChoice;
}

@Component({
  selector: 'app-stock-overview',
  imports: [
    CategoryPicker,
    IonButton,
    IonButtons,
    IonCheckbox,
    IonContent,
    IonFab,
    IonFabButton,
    IonFabList,
    IonFooter,
    IonHeader,
    IonIcon,
    IonThumbnail,
    IonItem,
    IonLabel,
    IonList,
    IonPopover,
    IonSearchbar,
    IonSpinner,
    IonSelect,
    IonSelectOption,
    IonText,
    IonToolbar,
    TranslatePipe,
  ],
  templateUrl: './stock-overview.html',
  styleUrl: './stock-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverview {
  readonly batches = input<StockBatchDetail[]>([]);
  readonly locations = input<StorageLocation[]>([]);
  readonly categories = input<ProductCategory[]>([]);
  /** Category whose products are listed (the sub page of a folder); `null` shows the folders and uncategorized products. */
  readonly categoryId = input<string | null>(null);
  readonly selectedLocationId = input<string | null>(null);
  readonly loading = input(false);
  /** Language code used to format numbers. */
  readonly language = input('en');

  readonly locationSelected = output<string>();
  readonly productSelected = output<string>();
  readonly folderSelected = output<string>();
  readonly createLocation = output<void>();
  /** Plus (add) or minus (remove) was chosen in the floating action menu. */
  readonly scanRequested = output<ScanMode>();
  readonly assignCategory = output<AssignCategoryValue>();
  readonly back = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly sorts: readonly StockSort[] = ['expiry', 'name'];
  protected readonly filters: readonly StockFilter[] = [
    'all',
    ...EXPIRY_STATUSES,
  ];
  protected readonly query = signal('');
  protected readonly sort = signal<StockSort>('expiry');
  protected readonly filter = signal<StockFilter>('all');
  protected readonly selecting = signal(false);
  protected readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly pendingChoice = signal<CategoryChoice | null>(null);

  /** Strict separation: only batches of the selected location are shown. */
  protected readonly locationBatches = computed(() => {
    const locationId = this.selectedLocationId();
    return locationId === null
      ? this.batches()
      : this.batches().filter((batch) => batch.locationId === locationId);
  });

  protected readonly currentCategory = computed(
    () =>
      this.categories().find((category) => category.id === this.categoryId()) ??
      null,
  );

  private readonly searching = computed(() => this.query().trim() !== '');

  /** Products matching the status filter, before the search is applied. */
  private readonly filteredProducts = computed<ProductStockSummary[]>(() => {
    const filter = this.filter();
    const sort = this.sort();
    const compare = (
      a: ProductStockSummary,
      b: ProductStockSummary,
    ): number => {
      if (sort === 'expiry' && a.nextExpiry !== b.nextExpiry) {
        // Products without stock have no expiry date and go last.
        if (a.nextExpiry === null) return 1;
        if (b.nextExpiry === null) return -1;
        return a.nextExpiry.localeCompare(b.nextExpiry);
      }
      return a.product.name.localeCompare(b.product.name);
    };
    return summarizeStockByProduct(this.locationBatches())
      .filter(({ statuses }) => filter === 'all' || statuses.includes(filter))
      .sort(compare);
  });

  /** The folders only exist on the top level; while searching, only those whose name matches. */
  protected readonly folders = computed<CategoryFolder[]>(() => {
    if (this.categoryId() !== null) {
      return [];
    }
    const query = this.query().trim().toLowerCase();
    const products = this.filteredProducts();
    return this.categories()
      .filter(
        (category) => !query || category.name.toLowerCase().includes(query),
      )
      .map((category) => ({
        category,
        members: products.filter(
          ({ categoryId }) => categoryId === category.id,
        ),
      }))
      .filter(({ members }) => members.length > 0)
      .map(({ category, members }) => ({
        category,
        productIds: members.map(({ product }) => product.id),
        status:
          EXPIRY_STATUSES.find((status) =>
            members.some((member) => member.statuses.includes(status)),
          ) ?? null,
        total: categoryTotal(
          members.map((member) => ({
            unit: member.product.unit,
            ...(member.product.amount ? { amount: member.product.amount } : {}),
            quantity: member.totalQuantity,
          })),
        ),
      }))
      .sort((a, b) => a.category.name.localeCompare(b.category.name));
  });

  /** Top level: products without category (all matches while searching). Sub page: the products of the category. */
  protected readonly products = computed<ProductStockSummary[]>(() => {
    const query = this.query().trim().toLowerCase();
    const categoryId = this.categoryId();
    return this.filteredProducts().filter(
      (summary) =>
        (categoryId !== null
          ? summary.categoryId === categoryId
          : this.searching() || summary.categoryId === undefined) &&
        (query === '' || summary.product.name.toLowerCase().includes(query)),
    );
  });

  protected readonly selectedCount = computed(() => this.selectedIds().size);
  protected readonly canApply = computed(() => {
    const choice = this.pendingChoice();
    return choice !== null && choice.newName !== '' && this.selectedCount() > 0;
  });

  constructor() {
    addIcons({
      add,
      checkboxOutline,
      checkmark,
      chevronBack,
      close,
      folder,
      funnel,
      imageOutline,
      location,
      remove,
      scan,
      swapVertical,
    });
  }

  protected formatNumber(value: number): string {
    return new Intl.NumberFormat(this.language(), {
      maximumFractionDigits: 2,
    }).format(value);
  }

  protected isSelected(productId: string): boolean {
    return this.selectedIds().has(productId);
  }

  protected isFolderSelected(folder: CategoryFolder): boolean {
    return folder.productIds.every((id) => this.selectedIds().has(id));
  }

  protected openProduct(productId: string): void {
    if (this.selecting()) {
      this.toggle([productId]);
    } else {
      this.productSelected.emit(productId);
    }
  }

  protected openFolder(folder: CategoryFolder): void {
    if (this.selecting()) {
      this.toggle(folder.productIds);
    } else {
      this.folderSelected.emit(folder.category.id);
    }
  }

  protected startSelecting(): void {
    this.selecting.set(true);
  }

  protected stopSelecting(): void {
    this.selecting.set(false);
    this.selectedIds.set(new Set());
    this.pendingChoice.set(null);
  }

  protected applyCategory(): void {
    const choice = this.pendingChoice();
    if (choice === null || !this.canApply()) {
      return;
    }
    this.assignCategory.emit({ productIds: [...this.selectedIds()], choice });
    this.stopSelecting();
  }

  /** Selects all given products, or deselects them if they are all selected already. */
  private toggle(productIds: string[]): void {
    const next = new Set(this.selectedIds());
    const allSelected = productIds.every((id) => next.has(id));
    for (const id of productIds) {
      if (allSelected) {
        next.delete(id);
      } else {
        next.add(id);
      }
    }
    this.selectedIds.set(next);
  }
}
