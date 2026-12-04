import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Language } from './language';
import { LanguageService } from './language-service';

@Component({
  selector: 'app-language-container',
  imports: [Language],
  template: `<app-language
    [language]="service.language()"
    (languageSelected)="service.select($event)"
    (back)="back()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageContainer {
  protected readonly service = inject(LanguageService);
  private readonly router = inject(Router);

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
