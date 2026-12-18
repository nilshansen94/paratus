import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

/** Story-only helper: switches the active language from the toolbar global. */
@Component({
  selector: 'app-story-locale',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StoryLocale {
  private readonly translate = inject(TranslateService);
  readonly lang = input('en');

  constructor() {
    effect(() => {
      this.translate.use(this.lang());
    });
  }
}
