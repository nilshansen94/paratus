import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { LanguageService } from '../language/language-service';
import { notifyOnError } from '../../core/notification-service';
import { StockAdd, StockAddValue } from './stock-add';
import { StockAddService } from './stock-add-service';

@Component({
  selector: 'app-stock-add-container',
  imports: [StockAdd],
  template: `@for (visit of [visit()]; track visit) {
    <app-stock-add
      [product]="service.product()"
      [locations]="service.locations()"
      [defaultLocationId]="service.defaultLocationId()"
      [locale]="language.language()"
      [loading]="service.loading()"
      (save)="save($event)"
      (cancelled)="close()"
      (createLocation)="createLocation()"
    />
  }`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StockAddContainer {
  protected readonly service = inject(StockAddService);
  protected readonly language = inject(LanguageService);
  private readonly router = inject(Router);
  private visited = false;
  /** Changing it recreates the form so a cached page never shows the previous entry. */
  protected readonly visit = signal(0);

  /** Bound from the `:productId` route parameter. */
  readonly productId = input.required<string>();

  constructor() {
    notifyOnError(this.service.error);
    effect(() => void this.service.load(this.productId()));
  }

  /** Ionic caches pages; reload when a cached page becomes active again (not on its first visit, the constructor loads then). */
  ionViewWillEnter(): void {
    if (this.visited) {
      this.visit.update((count) => count + 1);
      void this.service.load(this.productId());
    }
    this.visited = true;
  }

  protected async save(value: StockAddValue): Promise<void> {
    if (await this.service.add(this.productId(), value)) {
      this.close();
    }
  }

  protected createLocation(): void {
    void this.router.navigate(['/settings/storage-locations']);
  }

  protected close(): void {
    void this.router.navigate(['/stock', this.productId()]);
  }
}
