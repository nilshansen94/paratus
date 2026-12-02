import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Household } from '@paratus/shared';
import { AuthContext, MemberContext } from '../auth/auth-context';
import { isUniqueViolation } from '../common/db-errors';
import { StorageLocationEntity } from '../storage-locations/storage-location.entity';
import { HouseholdEntity, MemberEntity } from './household.entities';
import { lockHousehold } from './household-locking';

export const DEFAULT_LOCATION_NAMES = ['Pantry', 'Freezer'] as const;

@Injectable()
export class HouseholdsService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async create(user: AuthContext, name: string): Promise<Household> {
    if (user.householdId !== null) {
      throw new ConflictException('User already belongs to a household');
    }
    try {
      return await this.dataSource.transaction(async (manager) => {
        const household = await manager.save(HouseholdEntity, { name });
        await manager.insert(MemberEntity, {
          userId: user.userId,
          householdId: household.id,
          role: 'admin',
        });
        await manager.insert(
          StorageLocationEntity,
          DEFAULT_LOCATION_NAMES.map((locationName) => ({
            householdId: household.id,
            name: locationName,
          })),
        );
        return { id: household.id, name: household.name };
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('User already belongs to a household');
      }
      throw error;
    }
  }

  async getCurrent(user: MemberContext): Promise<Household> {
    const household = await this.dataSource.manager.findOneBy(HouseholdEntity, {
      id: user.householdId,
    });
    if (!household) throw new NotFoundException();
    return { id: household.id, name: household.name };
  }

  async rename(user: MemberContext, name: string): Promise<Household> {
    await this.dataSource.manager.update(
      HouseholdEntity,
      { id: user.householdId },
      { name },
    );
    return this.getCurrent(user);
  }

  /** Deleting is only allowed once the calling admin is the sole remaining member. */
  async delete(user: MemberContext): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const members = await lockHousehold(manager, user.householdId);
      if (user.role !== 'admin') throw new ForbiddenException();
      if (members.length > 1) {
        throw new ConflictException('Other members remain in the household');
      }
      await manager.delete(HouseholdEntity, { id: user.householdId });
    });
  }
}
