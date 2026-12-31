import {betterAuth} from 'better-auth';
import {bearer, oneTimeToken} from 'better-auth/plugins';
import {Pool} from 'pg';

export const AUTH_BASE_PATH = '/api/auth';

/** Used only when `AUTH_DEV_MODE=true` and no secret is configured. */
const DEV_SECRET = 'paratus-dev-only-secret-do-not-use-in-production';

export interface AuthConfig {
  secret: string;
  baseUrl: string;
  trustedOrigins: string[];
  google: { clientId: string; clientSecret: string } | null;
}

export function trustedOriginsFromEnv(env: NodeJS.ProcessEnv): string[] {
  return (env['AUTH_TRUSTED_ORIGINS'] ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
}

export function authConfigFromEnv(env: NodeJS.ProcessEnv): AuthConfig {
  const devMode = env['AUTH_DEV_MODE'] === 'true';
  const secret = env['BETTER_AUTH_SECRET'] ?? (devMode ? DEV_SECRET : '');
  const clientId = env['GOOGLE_CLIENT_ID'];
  const clientSecret = env['GOOGLE_CLIENT_SECRET'];
  const google = clientId && clientSecret ? { clientId, clientSecret } : null;
  if (!secret) throw new Error('BETTER_AUTH_SECRET is not set');
  if (!google && !devMode) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set');
  }
  return {
    secret,
    baseUrl: env['BETTER_AUTH_URL'] ?? 'http://localhost:3000',
    trustedOrigins: trustedOriginsFromEnv(env),
    google,
  };
}

/** Maps better-auth's model/field names to the snake_case schema created by the migrations. */
export function createAuth(config: AuthConfig, pool: Pool) {
  return betterAuth({
    database: pool,
    secret: config.secret,
    baseURL: config.baseUrl,
    basePath: AUTH_BASE_PATH,
    trustedOrigins: config.trustedOrigins,
    socialProviders: config.google ? { google: config.google } : {},
    plugins: [bearer(), oneTimeToken({expiresIn: 1, disableSetSessionCookie: true})],
    advanced: { database: { generateId: 'uuid' } },
    user: {
      modelName: 'users',
      fields: {
        name: 'display_name',
        emailVerified: 'email_verified',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    session: {
      modelName: 'sessions',
      fields: {
        userId: 'user_id',
        expiresAt: 'expires_at',
        ipAddress: 'ip_address',
        userAgent: 'user_agent',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    account: {
      modelName: 'accounts',
      encryptOAuthTokens: true,
      fields: {
        userId: 'user_id',
        accountId: 'account_id',
        providerId: 'provider_id',
        accessToken: 'access_token',
        refreshToken: 'refresh_token',
        idToken: 'id_token',
        accessTokenExpiresAt: 'access_token_expires_at',
        refreshTokenExpiresAt: 'refresh_token_expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
    verification: {
      modelName: 'verifications',
      fields: {
        expiresAt: 'expires_at',
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
