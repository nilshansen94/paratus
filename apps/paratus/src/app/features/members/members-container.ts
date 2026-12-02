import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Members } from './members';
import { MembersService } from './members-service';

@Component({
  selector: 'app-members-container',
  imports: [Members],
  template: `<app-members />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembersContainer {
  protected readonly service = inject(MembersService);
}
