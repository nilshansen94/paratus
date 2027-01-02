import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  IonBadge,
  IonButton,
  IonContent,
  IonFooter,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { addIcons } from 'ionicons';
import { copy, shieldCheckmark, shieldOutline, trash } from 'ionicons/icons';
import { ExpiryDate, Member, Role } from '@paratus/shared';
import { PageHeader } from '../page-header/page-header';

@Component({
  selector: 'app-members',
  imports: [
    IonBadge,
    IonButton,
    IonContent,
    IonFooter,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    PageHeader,
    TranslatePipe,
  ],
  templateUrl: './members.html',
  styleUrl: './members.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Members {
  readonly members = input<Member[]>([]);
  readonly currentUserId = input<string | null>(null);
  /** Last valid day of the current invite link (`YYYY-MM-DD`). */
  readonly inviteValidUntil = input<ExpiryDate | null>(null);
  /** True for the last admin while other members remain. */
  readonly leaveBlocked = input(false);
  /** True if leaving deletes the household (last admin, nobody else left). */
  readonly householdWillBeDeleted = input(false);
  readonly loading = input(false);

  /** The container creates a new invite link if none is valid and copies it. */
  readonly copyInviteLink = output<void>();
  readonly removeMember = output<string>();
  readonly changeRole = output<{ id: string; role: Role }>();
  readonly leaveHousehold = output<void>();
  readonly back = output<void>();

  constructor() {
    addIcons({ copy, shieldCheckmark, shieldOutline, trash });
  }

  protected readonly confirmingLeave = signal(false);
  protected readonly isAdmin = computed(
    () =>
      this.members().find((member) => member.id === this.currentUserId())
        ?.role === 'admin',
  );

  protected leave(): void {
    if (this.householdWillBeDeleted() && !this.confirmingLeave()) {
      this.confirmingLeave.set(true);
      return;
    }
    this.confirmingLeave.set(false);
    this.leaveHousehold.emit();
  }
}
