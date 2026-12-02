import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import { IonButton, IonInput, IonSpinner, IonText } from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { textOf } from '../ionic-events';

export type ScanMode = 'add' | 'remove';

@Component({
  selector: 'app-scan',
  imports: [IonButton, IonInput, IonSpinner, IonText, TranslatePipe],
  templateUrl: './scan.html',
  styleUrl: './scan.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Scan {
  readonly mode = input<ScanMode>('add');
  /** True while the camera is scanning or the backend looks up a code. */
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly scanRequested = output<void>();
  readonly barcodeEntered = output<string>();
  readonly withoutBarcode = output<void>();

  protected readonly textOf = textOf;
  protected readonly barcode = signal('');
  protected readonly canSubmit = computed(
    () => this.barcode().trim().length > 0 && !this.loading(),
  );

  protected submit(): void {
    if (this.canSubmit()) {
      this.barcodeEntered.emit(this.barcode().trim());
    }
  }
}
