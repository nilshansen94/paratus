import { Body, Controller, Get, NotFoundException, Post } from '@nestjs/common';
import {
  CreateDevSessionRequest,
  createDevSessionRequestSchema,
  Me,
  SessionResponse,
} from '@paratus/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { Access } from './access';
import { AuthContext, CurrentUser } from './auth-context';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Development-only sign-in; disabled unless `AUTH_DEV_MODE=true`. */
  @Access('public')
  @Post('dev/sessions')
  async createDevSession(
    @Body(new ZodValidationPipe(createDevSessionRequestSchema))
    body: CreateDevSessionRequest,
  ): Promise<SessionResponse> {
    if (process.env['AUTH_DEV_MODE'] !== 'true') throw new NotFoundException();
    return { token: await this.auth.createDevSession(body.displayName) };
  }

  @Access('user')
  @Get('me')
  me(@CurrentUser() user: AuthContext): Me {
    return this.auth.toMe(user);
  }
}
