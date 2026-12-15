import { Body, Controller, Get, Put } from '@nestjs/common';
import {
  ReminderPreferences,
  reminderPreferencesSchema,
} from '@paratus/shared';
import { Access } from '../auth/access';
import { AuthContext, CurrentUser } from '../auth/auth-context';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { RemindersService } from './reminders.service';

@Controller('me/reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Access('user')
  @Get()
  get(@CurrentUser() user: AuthContext): Promise<ReminderPreferences> {
    return this.reminders.get(user.userId);
  }

  @Access('user')
  @Put()
  save(
    @CurrentUser() user: AuthContext,
    @Body(new ZodValidationPipe(reminderPreferencesSchema))
    body: ReminderPreferences,
  ): Promise<ReminderPreferences> {
    return this.reminders.save(user.userId, body);
  }
}
