import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IonButton, IonContent, IonInput, IonSpinner } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { textOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';

export type ScanMode = 'add' | 'remove';

@Component({
  selector: 'app-scan',
  imports: [
    IonButton,
    IonContent,
    IonInput,
    IonSpinner,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './scan.html',
  styleUrl: './scan.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Scan {
  readonly mode = input<ScanMode>('add');
  /** True while the camera is scanning or the backend looks up a code. */
  readonly loading = input(false);
  /** Seconds until Open Food Facts may be asked again; 0 when not waiting. */
  readonly waitSeconds = input(0);

  readonly scanRequested = output<void>();
  readonly barcodeEntered = output<string>();
  readonly withoutBarcode = output<void>();
  /** Remove mode: pick the product from the stock instead of scanning. */
  readonly chooseFromStock = output<void>();
  readonly back = output<void>();

  protected readonly textOf = textOf;
  protected readonly barcode = signal('');
  protected readonly waiting = computed(() => this.waitSeconds() > 0);
  protected readonly canSubmit = computed(
    () => this.barcode().trim().length > 0 && !this.loading(),
  );

  protected submit(): void {
    if (this.canSubmit()) {
      this.barcodeEntered.emit(this.barcode().trim());
    }
  }
}
