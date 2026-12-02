import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { fromNodeHeaders } from 'better-auth/node';
import { Request } from 'express';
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

  /** Called by the web app after the Google redirect; requires the better-auth session cookie. */
  @Access('public')
  @Post('auth/session-token')
  async sessionToken(@Req() request: Request): Promise<SessionResponse> {
    const token = await this.auth.tokenFromCookies(
      fromNodeHeaders(request.headers),
    );
    if (!token) throw new UnauthorizedException();
    return { token };
  }

  @Access('user')
  @Get('me')
  me(@CurrentUser() user: AuthContext): Me {
    return this.auth.toMe(user);
  }
}
