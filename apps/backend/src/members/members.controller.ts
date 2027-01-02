import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  Member,
  UpdateMemberRoleRequest,
  updateMemberRoleRequestSchema,
} from '@paratus/shared';
import { Access } from '../auth/access';
import { AuthContext, CurrentUser, MemberContext } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MembersService } from './members.service';

@Controller('members')
export class MembersController {
  constructor(private readonly members: MembersService) {}

  @Get()
  list(@CurrentUser() user: MemberContext): Promise<Member[]> {
    return this.members.list(user);
  }

  @Post('leave')
  @HttpCode(204)
  leave(@CurrentUser() user: MemberContext): Promise<void> {
    return this.members.leave(user);
  }

  @Access('user')
  @Delete('me')
  @HttpCode(204)
  deleteAccount(@CurrentUser() user: AuthContext): Promise<void> {
    return this.members.deleteAccount(user);
  }

  @Access('admin')
  @Patch(':id')
  @HttpCode(204)
  changeRole(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(updateMemberRoleRequestSchema))
    body: UpdateMemberRoleRequest,
  ): Promise<void> {
    return this.members.changeRole(user, id, body.role);
  }

  @Access('admin')
  @Delete(':id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: MemberContext,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.members.remove(user, id);
  }
}
