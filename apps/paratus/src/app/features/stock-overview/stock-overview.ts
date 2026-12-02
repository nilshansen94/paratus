import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  EXPIRY_STATUSES,
  ExpiryStatus,
  StockBatchDetail,
  StorageLocation,
} from '@paratus/shared';
import { selectedOf, textOf } from '../ionic-events';

export type StockSort = 'expiry' | 'name';
export type StockFilter = 'all' | ExpiryStatus;

export interface StockGroup {
  location: StorageLocation;
  batches: StockBatchDetail[];
}

const STATUS_COLORS: Record<ExpiryStatus, string> = {
  expired: 'danger',
  'expiring-soon': 'warning',
  'long-lasting': 'success',
};

@Component({
  selector: 'app-stock-overview',
  imports: [
    IonBadge,
    IonButton,
    IonItem,
    IonLabel,
    IonList,
    IonListHeader,
    IonSearchbar,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './stock-overview.html',
  styleUrl: './stock-overview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockOverview {
  readonly batches = input<StockBatchDetail[]>([]);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly batchSelected = output<string>();
  readonly scanRequested = output<void>();

  protected readonly textOf = textOf;
  protected readonly selectedOf = selectedOf;
  protected readonly statusColors = STATUS_COLORS;
  protected readonly filters: readonly StockFilter[] = [
    'all',
    ...EXPIRY_STATUSES,
  ];
  protected readonly query = signal('');
  protected readonly sort = signal<StockSort>('expiry');
  protected readonly filter = signal<StockFilter>('all');

  protected readonly groups = computed<StockGroup[]>(() => {
    const query = this.query().trim().toLowerCase();
    const filter = this.filter();
    const sort = this.sort();
    const visible = this.batches().filter(
      (batch) =>
        (filter === 'all' || batch.expiryStatus === filter) &&
        (query === '' ||
          batch.product.name.toLowerCase().includes(query) ||
          batch.product.category?.toLowerCase().includes(query)),
    );
    const byLocation = new Map<string, StockGroup>();
    for (const batch of visible) {
      const group = byLocation.get(batch.location.id) ?? {
        location: batch.location,
        batches: [],
      };
      group.batches.push(batch);
      byLocation.set(batch.location.id, group);
    }
    const compare = (a: StockBatchDetail, b: StockBatchDetail): number =>
      sort === 'name'
        ? a.product.name.localeCompare(b.product.name)
        : a.expiryDate.localeCompare(b.expiryDate);
    return [...byLocation.values()]
      .map((group) => ({ ...group, batches: group.batches.sort(compare) }))
      .sort((a, b) => a.location.name.localeCompare(b.location.name));
  });

  protected setSort(value: string): void {
    if (value === 'expiry' || value === 'name') {
      this.sort.set(value);
    }
  }

  protected setFilter(value: string): void {
    const match = this.filters.find((filter) => filter === value);
    if (match) {
      this.filter.set(match);
    }
  }
}
