import {Inject, Injectable} from '@nestjs/common';
import {InjectDataSource} from '@nestjs/typeorm';
import {randomUUID} from 'node:crypto';
import {DataSource} from 'typeorm';
import {Me, Role} from '@paratus/shared';
import {AuthContext} from './auth-context';
import {Auth} from './better-auth';

export const BETTER_AUTH = Symbol('BETTER_AUTH');

interface ContextRow {
  household_id: string | null;
  role: Role | null;
}

const bearerHeaders = (token: string) =>
  new Headers({ authorization: `Bearer ${token}` });

/** Resolves bearer tokens through better-auth and adds the household membership. */
@Injectable()
export class AuthService {
  constructor(
    @Inject(BETTER_AUTH) private readonly auth: Auth,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async authenticate(token: string): Promise<AuthContext | null> {
    const session = await this.auth.api.getSession({
      headers: bearerHeaders(token),
    });
    if (!session) return null;
    const rows: ContextRow[] = await this.dataSource.query(
      'SELECT household_id, role FROM household_members WHERE user_id = $1',
      [session.user.id],
    );
    return {
      userId: session.user.id,
      displayName: session.user.name,
      householdId: rows[0]?.household_id ?? null,
      role: rows[0]?.role ?? null,
    };
  }

  /** Exchanges the browser session cookie of the Google redirect flow for a bearer token. */
  async tokenFromCookies(headers: Headers): Promise<string | null> {
    const session = await this.auth.api.getSession({ headers });
    return session?.session.token ?? null;
  }

  /** Starts Google sign-in; the state cookie in the returned headers must reach the browser that finishes the flow. */
  async startNativeSignIn(): Promise<{url: string; setCookies: string[]}> {
    const callbackURL = '/api/v1/auth/native-callback';
    const {headers, response} = await this.auth.api.signInSocial({
      body: {
        provider: 'google',
        callbackURL,
        errorCallbackURL: `${callbackURL}?error=sign_in_failed`,
      },
      returnHeaders: true,
    });
    if (!response.url) throw new Error('better-auth returned no Google URL');
    return {url: response.url, setCookies: headers.getSetCookie()};
  }

  /** Turns the browser session cookie into a short-lived single-use token for the app deep link. */
  async createOneTimeToken(headers: Headers): Promise<string | null> {
    const session = await this.auth.api.getSession({headers});
    if (!session) return null;
    const {token} = await this.auth.api.generateOneTimeToken({headers});
    return token;
  }

  /** Consumes a one-time token; @returns the bearer token or `null` if invalid, used or expired. */
  async tokenFromOneTimeToken(token: string): Promise<string | null> {
    try {
      const session = await this.auth.api.verifyOneTimeToken({
        body: {token},
      });
      return session.session.token;
    } catch {
      return null;
    }
  }

  /** Development only: creates a user with a better-auth session. */
  async createDevSession(displayName: string): Promise<string> {
    const { internalAdapter } = await this.auth.$context;
    const user = await internalAdapter.createUser(
      {
        name: displayName,
        email: `${randomUUID()}@dev.invalid`,
        emailVerified: true,
      },
      { method: 'dev' },
    );
    const session = await internalAdapter.createSession(user.id);
    return session.token;
  }

  toMe(context: AuthContext): Me {
    return {
      id: context.userId,
      displayName: context.displayName,
      householdId: context.householdId,
      role: context.role,
    };
  }
}
