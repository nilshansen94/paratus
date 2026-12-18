import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ACCESS_KEY, AccessLevel } from './access';
import { AuthedRequest } from './auth-context';
import { AuthService } from './auth.service';

/** Global guard: authenticates the bearer token and enforces household membership/role. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const level =
      this.reflector.getAllAndOverride<AccessLevel | undefined>(ACCESS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? 'member';
    if (level === 'public') return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const match = /^Bearer (\S+)$/i.exec(request.headers.authorization ?? '');
    const authContext = match ? await this.auth.authenticate(match[1]) : null;
    if (!authContext) throw new UnauthorizedException();
    request.auth = authContext;

    if (level === 'member' && authContext.householdId === null) {
      throw new ForbiddenException('Household membership required');
    }
    if (level === 'admin' && authContext.role !== 'admin') {
      throw new ForbiddenException('Household admin required');
    }
    return true;
  }
}
