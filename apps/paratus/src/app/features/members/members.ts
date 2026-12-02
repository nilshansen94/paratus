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
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSpinner,
  IonText,
} from '@ionic/angular';
import { TranslatePipe } from '@ngx-translate/core';
import { ExpiryDate, Member } from '@paratus/shared';

@Component({
  selector: 'app-members',
  imports: [
    IonBadge,
    IonButton,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSpinner,
    IonText,
    TranslatePipe,
  ],
  templateUrl: './members.html',
  styleUrl: './members.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Members {
  readonly members = input<Member[]>([]);
  readonly currentUserId = input<string | null>(null);
  /** Active invite link, if one exists. */
  readonly inviteLink = input<string | null>(null);
  /** Last valid day of the invite link (`YYYY-MM-DD`). */
  readonly inviteValidUntil = input<ExpiryDate | null>(null);
  /** True for the last admin while other members remain. */
  readonly leaveBlocked = input(false);
  /** True if leaving deletes the household (last admin, nobody else left). */
  readonly householdWillBeDeleted = input(false);
  readonly loading = input(false);
  /** Translation key of the error to show. */
  readonly error = input<string | null>(null);

  readonly createInvite = output<void>();
  readonly copyInviteLink = output<void>();
  readonly removeMember = output<string>();
  readonly leaveHousehold = output<void>();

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
