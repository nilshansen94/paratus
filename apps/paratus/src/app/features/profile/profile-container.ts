import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Profile } from './profile';
import { ProfileService } from './profile-service';

@Component({
  selector: 'app-profile-container',
  imports: [Profile],
  template: `<app-profile />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileContainer {
  protected readonly service = inject(ProfileService);
}
