import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { HouseholdSetup } from './household-setup';
import { HouseholdSetupService } from './household-setup-service';

@Component({
  selector: 'app-household-setup-container',
  imports: [HouseholdSetup],
  template: `<app-household-setup />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HouseholdSetupContainer {
  protected readonly service = inject(HouseholdSetupService);
}
