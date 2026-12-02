import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { Role } from '@paratus/shared';

/** The authenticated caller, resolved by `AuthGuard` on every request. */
export interface AuthContext {
  userId: string;
  displayName: string;
  householdId: string | null;
  role: Role | null;
}

/** Context of a caller that is a household member (guaranteed by `@Access('member' | 'admin')`). */
export interface MemberContext extends AuthContext {
  householdId: string;
  role: Role;
}

export type AuthedRequest = Request & { auth?: AuthContext };

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const auth = context.switchToHttp().getRequest<AuthedRequest>().auth;
    if (!auth) throw new Error('AuthGuard did not run');
    return auth;
  },
);
