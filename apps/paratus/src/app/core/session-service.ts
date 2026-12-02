import { Service, computed, signal } from '@angular/core';

/** In-memory sign-in and household state used by the route guards. Token storage is added with the auth integration. */
@Service()
export class SessionService {
  private readonly signedInState = signal(false);
  private readonly householdIdState = signal<string | null>(null);

  readonly signedIn = this.signedInState.asReadonly();
  readonly householdId = this.householdIdState.asReadonly();
  readonly hasHousehold = computed(() => this.householdIdState() !== null);

  signIn(householdId: string | null): void {
    this.signedInState.set(true);
    this.householdIdState.set(householdId);
  }

  joinHousehold(householdId: string): void {
    this.householdIdState.set(householdId);
  }

  leaveHousehold(): void {
    this.householdIdState.set(null);
  }

  signOut(): void {
    this.signedInState.set(false);
    this.householdIdState.set(null);
  }
}
