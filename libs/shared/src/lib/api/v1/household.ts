import { z } from 'zod';
import { expiryDateSchema } from '../../domain/expiry';
import { memberSchema } from '../../domain/member';
import { roleSchema } from '../../domain/role';

const nameSchema = z.string().trim().min(1).max(100);

export const householdSchema = z.object({
  id: z.uuid(),
  name: nameSchema,
});
export type Household = z.infer<typeof householdSchema>;

/** `POST /api/v1/households`; the caller becomes admin and default storage locations are created. */
export const createHouseholdRequestSchema = z.object({ name: nameSchema });
export type CreateHouseholdRequest = z.infer<
  typeof createHouseholdRequestSchema
>;

/** `PATCH /api/v1/households/current` (admin only). */
export const updateHouseholdRequestSchema = createHouseholdRequestSchema;
export type UpdateHouseholdRequest = CreateHouseholdRequest;

/** Invite links are valid for this many days and reusable until expiry. */
export const INVITE_VALIDITY_DAYS = 7;

/** `POST /api/v1/invites` (admin only); returns the still-valid invite or creates a new one. */
export const inviteSchema = z.object({
  token: z.string().min(1),
  /** Last valid day, `YYYY-MM-DD`. */
  validUntil: expiryDateSchema,
});
export type Invite = z.infer<typeof inviteSchema>;

export const membersResponseSchema = z.array(memberSchema);
export type MembersResponse = z.infer<typeof membersResponseSchema>;

/** `PATCH /api/v1/members/:id` (admin only). */
export const updateMemberRoleRequestSchema = z.object({ role: roleSchema });
export type UpdateMemberRoleRequest = z.infer<
  typeof updateMemberRoleRequestSchema
>;
