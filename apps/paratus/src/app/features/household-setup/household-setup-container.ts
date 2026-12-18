import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { notifyOnError } from '../../core/notification-service';
import { HouseholdSetup } from './household-setup';
import { HouseholdSetupService } from './household-setup-service';

@Component({
  selector: 'app-household-setup-container',
  imports: [HouseholdSetup],
  template: `<app-household-setup
    [loading]="service.loading()"
    (createHousehold)="create($event)"
    (joinHousehold)="join($event)"
  />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HouseholdSetupContainer {
  protected readonly service = inject(HouseholdSetupService);
  private readonly router = inject(Router);

  constructor() {
    notifyOnError(this.service.error);
  }

  protected async create(name: string): Promise<void> {
    await this.done(
      await this.service.create(name),
      '/settings/storage-locations',
    );
  }

  protected async join(invite: string): Promise<void> {
    await this.done(await this.service.join(invite), '/stock');
  }

  private async done(succeeded: boolean, target: string): Promise<void> {
    if (succeeded) {
      await this.router.navigate([target]);
    }
  }
}
