import {
  ConflictException,
  GoneException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Household, Invite, INVITE_VALIDITY_DAYS } from '@paratus/shared';
import { AuthContext, MemberContext } from '../auth/auth-context';
import { isUniqueViolation, today } from '../common/db-errors';
import {
  HouseholdEntity,
  InviteEntity,
  MemberEntity,
} from '../households/household.entities';

function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

@Injectable()
export class InvitesService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Returns the newest still-valid invite of the household or creates a new one. */
  async getOrCreate(admin: MemberContext): Promise<Invite> {
    const now = today();
    const existing = await this.dataSource
      .getRepository(InviteEntity)
      .createQueryBuilder('invite')
      .where('invite.household_id = :householdId', {
        householdId: admin.householdId,
      })
      .andWhere('invite.valid_until >= :now', { now })
      .orderBy('invite.valid_until', 'DESC')
      .getOne();
    if (existing) {
      return { token: existing.token, validUntil: existing.validUntil };
    }
    const invite = await this.dataSource.manager.save(InviteEntity, {
      token: randomBytes(24).toString('base64url'),
      householdId: admin.householdId,
      validUntil: addDays(now, INVITE_VALIDITY_DAYS),
      createdBy: admin.userId,
    });
    return { token: invite.token, validUntil: invite.validUntil };
  }

  async accept(user: AuthContext, token: string): Promise<Household> {
    if (user.householdId !== null) {
      throw new ConflictException('User already belongs to a household');
    }
    const invite = await this.dataSource.manager.findOneBy(InviteEntity, {
      token,
    });
    if (!invite) throw new NotFoundException('Unknown invite');
    if (invite.validUntil < today()) throw new GoneException('Invite expired');
    try {
      await this.dataSource.manager.insert(MemberEntity, {
        userId: user.userId,
        householdId: invite.householdId,
        role: 'member',
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('User already belongs to a household');
      }
      throw error;
    }
    const household = await this.dataSource.manager.findOneByOrFail(
      HouseholdEntity,
      { id: invite.householdId },
    );
    return { id: household.id, name: household.name };
  }
}
