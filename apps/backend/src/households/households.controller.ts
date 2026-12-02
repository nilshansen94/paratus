import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Patch,
  Post,
} from '@nestjs/common';
import {
  CreateHouseholdRequest,
  createHouseholdRequestSchema,
  Household,
  UpdateHouseholdRequest,
  updateHouseholdRequestSchema,
} from '@paratus/shared';
import { Access } from '../auth/access';
import { AuthContext, CurrentUser, MemberContext } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { HouseholdsService } from './households.service';

@Controller('households')
export class HouseholdsController {
  constructor(private readonly households: HouseholdsService) {}

  @Access('user')
  @Post()
  create(
    @CurrentUser() user: AuthContext,
    @Body(new ZodValidationPipe(createHouseholdRequestSchema))
    body: CreateHouseholdRequest,
  ): Promise<Household> {
    return this.households.create(user, body.name);
  }

  @Get('current')
  current(@CurrentUser() user: MemberContext): Promise<Household> {
    return this.households.getCurrent(user);
  }

  @Access('admin')
  @Patch('current')
  rename(
    @CurrentUser() user: MemberContext,
    @Body(new ZodValidationPipe(updateHouseholdRequestSchema))
    body: UpdateHouseholdRequest,
  ): Promise<Household> {
    return this.households.rename(user, body.name);
  }

  @Access('admin')
  @Delete('current')
  @HttpCode(204)
  delete(@CurrentUser() user: MemberContext): Promise<void> {
    return this.households.delete(user);
  }
}
