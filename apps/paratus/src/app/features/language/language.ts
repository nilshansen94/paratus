import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import {
  IonContent,
  IonItem,
  IonList,
  IonRadio,
  IonRadioGroup,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import {
  isSupportedLanguage,
  SUPPORTED_LANGUAGES,
  SupportedLanguage,
} from '../../i18n/provide-i18n';
import { selectedOf } from '../ionic-events';
import { PageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-language',
  imports: [
    IonContent,
    IonItem,
    IonList,
    IonRadio,
    IonRadioGroup,
    PageHeader,
    TranslatePipe,
  ],
  template: `
    <app-page-header title="language.title" backButton (back)="back.emit()" />
    <ion-content>
      <ion-radio-group
        [value]="language()"
        [attr.aria-label]="'language.title' | translate"
        (ionChange)="choose(selectedOf($event))"
      >
        <ion-list>
          @for (option of languages; track option) {
            <ion-item>
              <ion-radio [value]="option" justify="space-between">{{
                'language.names.' + option | translate
              }}</ion-radio>
            </ion-item>
          }
        </ion-list>
      </ion-radio-group>
    </ion-content>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Language {
  readonly language = input<SupportedLanguage>('en');

  readonly languageSelected = output<SupportedLanguage>();
  readonly back = output<void>();

  protected readonly languages = SUPPORTED_LANGUAGES;
  protected readonly selectedOf = selectedOf;

  protected choose(value: string): void {
    if (isSupportedLanguage(value) && value !== this.language()) {
      this.languageSelected.emit(value);
    }
  }
}
