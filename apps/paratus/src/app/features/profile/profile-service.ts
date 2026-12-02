import { computed, inject, Service } from '@angular/core';
import { SessionService } from '../../core/session-service';

@Service()
export class ProfileService {
  private readonly session = inject(SessionService);

  readonly displayName = computed(() => this.session.me()?.displayName ?? null);
  readonly role = computed(() => this.session.me()?.role ?? null);
}
