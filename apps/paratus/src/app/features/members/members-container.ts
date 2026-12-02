import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Members } from './members';
import { MembersService } from './members-service';

@Component({
  selector: 'app-members-container',
  imports: [Members],
  template: `<app-members (back)="back()" />`,
  styles: ``,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembersContainer {
  protected readonly service = inject(MembersService);
  private readonly router = inject(Router);

  protected back(): void {
    void this.router.navigate(['/settings']);
  }
}
