import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Reminders } from './reminders';
import { RemindersService } from './reminders-service';

@Component({
  selector: 'app-reminders-container',
  imports: [Reminders],
  template: `<app-reminders (back)="back()" />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemindersContainer {
  protected readonly service = inject(RemindersService);
  private readonly router = inject(Router);

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
