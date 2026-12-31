import {z} from 'zod';
import {roleSchema} from '../../domain/role';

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

/** `POST /api/v1/auth/native-token`; exchanges the one-time token of the app deep link. */
export const nativeTokenRequestSchema = z.object({
  token: z.string().min(1),
});
export type NativeTokenRequest = z.infer<typeof nativeTokenRequestSchema>;

/** Deep link the backend redirects to after Google sign-in in the system browser. */
export const NATIVE_AUTH_CALLBACK_URL = 'com.paratus.app://auth/callback';

/** `GET /api/v1/me` */
export const meSchema = z.object({
  id: z.uuid(),
  displayName: z.string().min(1),
  householdId: z.uuid().nullable(),
  role: roleSchema.nullable(),
});
export type Me = z.infer<typeof meSchema>;
