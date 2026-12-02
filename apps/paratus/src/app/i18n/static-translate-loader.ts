import { Injectable } from '@angular/core';
import { TranslateLoader, TranslationObject } from '@ngx-translate/core';
import { Observable, of } from 'rxjs';
import de from './de.json';
import en from './en.json';

const TRANSLATIONS: Record<string, TranslationObject> = { en, de };

@Injectable()
export class StaticTranslateLoader extends TranslateLoader {
  getTranslation(lang: string): Observable<TranslationObject> {
    return of(TRANSLATIONS[lang] ?? {});
  }
}
