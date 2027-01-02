import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  Household,
  householdSchema,
  Invite,
  inviteSchema,
  Me,
  Member,
  memberSchema,
  meSchema,
  Role,
  sessionResponseSchema
} from '@paratus/shared';
import { firstValueFrom } from 'rxjs';
import { z } from 'zod';
import { API } from './api';

/** Typed client for sign-in, household, member and invite endpoints. */
@Service()
export class HouseholdApi {
  private readonly http = inject(HttpClient);

  /** Development sign-in until Google login is integrated. */
  async createDevSession(displayName: string): Promise<string> {
    const body = await firstValueFrom(
      this.http.post<unknown>(`${API}/dev/sessions`, { displayName }),
    );
    return sessionResponseSchema.parse(body).token;
  }

  async me(): Promise<Me> {
    return meSchema.parse(
      await firstValueFrom(this.http.get<unknown>(`${API}/me`)),
    );
  }

  async createHousehold(name: string): Promise<Household> {
    return householdSchema.parse(
      await firstValueFrom(
        this.http.post<unknown>(`${API}/households`, { name }),
      ),
    );
  }

  async acceptInvite(token: string): Promise<Household> {
    return householdSchema.parse(
      await firstValueFrom(
        this.http.post<unknown>(
          `${API}/invites/${encodeURIComponent(token)}/accept`,
          {},
        ),
      ),
    );
  }

  async createInvite(): Promise<Invite> {
    return inviteSchema.parse(
      await firstValueFrom(this.http.post<unknown>(`${API}/invites`, {})),
    );
  }

  async listMembers(): Promise<Member[]> {
    const body = await firstValueFrom(this.http.get<unknown>(`${API}/members`));
    return z.array(memberSchema).parse(body);
  }

  async removeMember(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/members/${id}`));
  }

  async changeRole(id: string, role: Role): Promise<void> {
    await firstValueFrom(this.http.patch(`${API}/members/${id}`, { role }));
  }

  async leave(): Promise<void> {
    await firstValueFrom(this.http.post(`${API}/members/leave`, {}));
  }

  /** Deletes the current user; created data stays in the household. */
  async deleteAccount(): Promise<void> {
    await firstValueFrom(this.http.delete(`${API}/members/me`));
  }
}
