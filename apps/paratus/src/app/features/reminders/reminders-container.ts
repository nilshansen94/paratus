import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { Reminders } from './reminders';
import { RemindersService } from './reminders-service';

@Component({
  selector: 'app-reminders-container',
  imports: [Reminders],
  template: `<app-reminders
    [leadTimesDays]="service.leadTimesDays()"
    [loading]="service.loading()"
    [permissionDenied]="service.permission() === 'denied'"
    (save)="service.save($event)"
    (back)="back()"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemindersContainer {
  protected readonly service = inject(RemindersService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
    void this.service.load();
  }

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
