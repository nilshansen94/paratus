import {ChangeDetectionStrategy, Component, computed, input, output, signal,} from '@angular/core';
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonPopover,
  IonSpinner,
} from '@ionic/angular';
import {TranslatePipe} from '@ngx-translate/core';
import {ProductCategory} from '@paratus/shared';
import {addIcons} from 'ionicons';
import {add, create, trash} from 'ionicons/icons';
import {textOf} from '../ionic-events';
import {PageHeader} from '../page-header/page-header';

export interface RenameCategoryValue {
  id: string;
  name: string;
}

@Component({
  selector: 'app-product-categories',
  imports: [
    IonButton,
    IonContent,
    IonFab,
    IonFabButton,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonPopover,
    IonSpinner,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './product-categories.html',
  styleUrl: './product-categories.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCategories {
  constructor() {
    addIcons({add, create, trash});
  }

  readonly categories = input<ProductCategory[]>([]);
  readonly loading = input(false);

  readonly addCategory = output<string>();
  readonly renameCategory = output<RenameCategoryValue>();
  readonly deleteCategory = output<string>();
  readonly back = output<void>();

  protected readonly textOf = textOf;
  protected readonly adding = signal(false);
  protected readonly newName = signal('');
  protected readonly renamingId = signal<string | null>(null);
  protected readonly renameName = signal('');
  protected readonly deletingId = signal<string | null>(null);

  protected readonly canAdd = computed(
    () => this.newName().trim().length > 0 && !this.loading(),
  );
  protected readonly canRename = computed(
    () => this.renameName().trim().length > 0 && !this.loading(),
  );
  protected readonly deleting = computed(
    () =>
      this.categories().find((category) => category.id === this.deletingId()) ??
      null,
  );

  protected add(): void {
    if (this.canAdd()) {
      this.addCategory.emit(this.newName().trim());
      this.cancelAdd();
    }
  }

  protected cancelAdd(): void {
    this.newName.set('');
    this.adding.set(false);
  }

  protected startRename(category: ProductCategory): void {
    this.renamingId.set(category.id);
    this.renameName.set(category.name);
  }

  protected cancelRename(): void {
    this.renamingId.set(null);
  }

  protected confirmRename(): void {
    const id = this.renamingId();
    if (id !== null && this.canRename()) {
      this.renameCategory.emit({id, name: this.renameName().trim()});
      this.cancelRename();
    }
  }

  protected confirmDelete(): void {
    const id = this.deletingId();
    if (id !== null) {
      this.deleteCategory.emit(id);
      this.deletingId.set(null);
    }
  }
}
