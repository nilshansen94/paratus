import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Settings, SettingsEntry } from './settings';

@Component({
  selector: 'app-settings-container',
  imports: [Settings],
  template: `<app-settings (entrySelected)="open($event)" />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsContainer {
  private readonly router = inject(Router);

  protected open(entry: SettingsEntry): void {
    void this.router.navigate(['/settings', entry]);
  }
}
