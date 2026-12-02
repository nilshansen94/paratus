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
  IonContent,
  IonFab,
  IonFabButton,
  IonFabList,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonSearchbar,
  IonSpinner,
  IonText,
  IonToolbar,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  EXPIRY_STATUSES,
  ExpiryStatus,
  ProductStockSummary,
  StockBatchDetail,
  summarizeStockByProduct,
} from '@paratus/shared';
import { addIcons } from 'ionicons';
import { add, checkmark, funnel, remove, swapVertical } from 'ionicons/icons';
import { textOf } from '../ionic-events';
import { ScanMode } from '../scan/scan';

export type StockSort = 'expiry' | 'name';
export type StockFilter = 'all' | ExpiryStatus;

@Component({
  selector: 'app-stock-overview',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonFab,
    IonFabButton,
    IonFabList,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonPopover,
    IonSearchbar,
    IonSpinner,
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
  readonly loading = input(false);

  readonly productSelected = output<string>();
  /** Plus (add) or minus (remove) was chosen in the floating action menu. */
  readonly scanRequested = output<ScanMode>();

  protected readonly textOf = textOf;
  protected readonly sorts: readonly StockSort[] = ['expiry', 'name'];
  protected readonly filters: readonly StockFilter[] = [
    'all',
    ...EXPIRY_STATUSES,
  ];
  protected readonly query = signal('');
  protected readonly sort = signal<StockSort>('expiry');
  protected readonly filter = signal<StockFilter>('all');

  protected readonly products = computed<ProductStockSummary[]>(() => {
    const query = this.query().trim().toLowerCase();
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
    return summarizeStockByProduct(this.batches())
      .filter(
        ({ product, statuses }) =>
          (filter === 'all' || statuses.includes(filter)) &&
          (query === '' ||
            product.name.toLowerCase().includes(query) ||
            product.category?.toLowerCase().includes(query)),
      )
      .sort(compare);
  });

  constructor() {
    addIcons({ add, checkmark, funnel, remove, swapVertical });
  }
}
