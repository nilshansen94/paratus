import { computed, Service, signal } from '@angular/core';
import { Me } from '@paratus/shared';

/** In-memory sign-in state used by the route guards and the HTTP interceptor. The token is persisted by `TokenStore` (see `AuthSession`). */
@Service()
export class SessionService {
  private readonly tokenState = signal<string | null>(null);
  private readonly meState = signal<Me | null>(null);

  readonly token = this.tokenState.asReadonly();
  readonly me = this.meState.asReadonly();
  readonly signedIn = computed(() => this.tokenState() !== null);
  readonly userId = computed(() => this.meState()?.id ?? null);
  readonly householdId = computed(() => this.meState()?.householdId ?? null);
  readonly hasHousehold = computed(() => this.householdId() !== null);
  readonly isAdmin = computed(() => this.meState()?.role === 'admin');

  signIn(token: string): void {
    this.tokenState.set(token);
  }

  /** Sets the profile after sign-in and updates it after household changes (create, join, leave). */
  setMe(me: Me): void {
    this.meState.set(me);
  }

  signOut(): void {
    this.tokenState.set(null);
    this.meState.set(null);
  }
}
