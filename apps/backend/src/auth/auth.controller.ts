import {Body, Controller, Get, NotFoundException, Post, Query, Req, Res, UnauthorizedException,} from '@nestjs/common';
import {fromNodeHeaders} from 'better-auth/node';
import {Request, Response} from 'express';
import {
  CreateDevSessionRequest,
  createDevSessionRequestSchema,
  Me,
  NATIVE_AUTH_CALLBACK_URL,
  NativeTokenRequest,
  nativeTokenRequestSchema,
  SessionResponse,
} from '@paratus/shared';
import {ZodValidationPipe} from '../common/zod-validation.pipe';
import {Access} from './access';
import {AuthContext, CurrentUser} from './auth-context';
import {AuthService} from './auth.service';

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

  /** Opened in the system browser so that the OAuth state cookie is stored where the Google redirect returns. */
  @Access('public')
  @Get('auth/native-start')
  async nativeStart(@Res() response: Response): Promise<void> {
    const {url, setCookies} = await this.auth.startNativeSignIn();
    for (const cookie of setCookies) response.append('Set-Cookie', cookie);
    response.redirect(url);
  }

  /** Google redirect target of the native app: hands the session over to the app through its deep link. */
  @Access('public')
  @Get('auth/native-callback')
  async nativeCallback(
    @Req() request: Request,
    @Res() response: Response,
    @Query('error') error?: string,
  ): Promise<void> {
    const token = error
      ? null
      : await this.auth.createOneTimeToken(fromNodeHeaders(request.headers));
    const target = new URL(NATIVE_AUTH_CALLBACK_URL);
    if (token) target.searchParams.set('token', token);
    else target.searchParams.set('error', error || 'no_session');
    response.redirect(target.toString());
  }

  @Access('public')
  @Post('auth/native-token')
  async nativeToken(
    @Body(new ZodValidationPipe(nativeTokenRequestSchema))
    body: NativeTokenRequest,
  ): Promise<SessionResponse> {
    const token = await this.auth.tokenFromOneTimeToken(body.token);
    if (!token) throw new UnauthorizedException();
    return {token};
  }

  @Access('user')
  @Get('me')
  me(@CurrentUser() user: AuthContext): Me {
    return this.auth.toMe(user);
  }
}
