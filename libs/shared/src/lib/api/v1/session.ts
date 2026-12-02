import { z } from 'zod';
import { roleSchema } from '../../domain/role';

/** `POST /api/v1/dev/sessions`; development-only replacement for Google sign-in. */
export const createDevSessionRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(100),
});
export type CreateDevSessionRequest = z.infer<
  typeof createDevSessionRequestSchema
>;

export const sessionResponseSchema = z.object({
  token: z.string().min(1),
});
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

/** `GET /api/v1/me` */
export const meSchema = z.object({
  id: z.uuid(),
  displayName: z.string().min(1),
  householdId: z.uuid().nullable(),
  role: roleSchema.nullable(),
});
export type Me = z.infer<typeof meSchema>;
