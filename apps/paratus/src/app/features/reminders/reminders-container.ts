import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Reminders } from './reminders';
import { RemindersService } from './reminders-service';

@Component({
  selector: 'app-reminders-container',
  imports: [Reminders],
  template: `<app-reminders />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemindersContainer {
  protected readonly service = inject(RemindersService);
}
