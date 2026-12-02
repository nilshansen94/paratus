import { Controller, HttpCode, Param, Post } from '@nestjs/common';
import { Household, Invite } from '@paratus/shared';
import { Access } from '../auth/access';
import { AuthContext, CurrentUser, MemberContext } from '../auth/auth-context';
import { InvitesService } from './invites.service';

@Controller('invites')
export class InvitesController {
  constructor(private readonly invites: InvitesService) {}

  @Access('admin')
  @Post()
  @HttpCode(200)
  getOrCreate(@CurrentUser() user: MemberContext): Promise<Invite> {
    return this.invites.getOrCreate(user);
  }

  @Access('user')
  @Post(':token/accept')
  @HttpCode(200)
  accept(
    @CurrentUser() user: AuthContext,
    @Param('token') token: string,
  ): Promise<Household> {
    return this.invites.accept(user, token);
  }
}
