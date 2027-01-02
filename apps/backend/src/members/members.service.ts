import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, EntityManager } from 'typeorm';
import { Member, Role } from '@paratus/shared';
import { AuthContext, MemberContext } from '../auth/auth-context';
import {
  HouseholdEntity,
  MemberEntity,
} from '../households/household.entities';
import { lockHousehold } from '../households/household-locking';

@Injectable()
export class MembersService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async list(user: MemberContext): Promise<Member[]> {
    const rows: { id: string; display_name: string; role: Role }[] =
      await this.dataSource.query(
        `SELECT u.id, u.display_name, m.role
           FROM household_members m JOIN users u ON u.id = m.user_id
          WHERE m.household_id = $1
          ORDER BY m.joined_at, u.id`,
        [user.householdId],
      );
    return rows.map((row) => ({
      id: row.id,
      displayName: row.display_name,
      role: row.role,
    }));
  }

  async remove(admin: MemberContext, userId: string): Promise<void> {
    if (userId === admin.userId) {
      throw new BadRequestException('Use leave to remove yourself');
    }
    await this.dataSource.transaction(async (manager) => {
      const members = await lockHousehold(manager, admin.householdId);
      const target = members.find((member) => member.userId === userId);
      if (!target) throw new NotFoundException();
      await manager.delete(MemberEntity, { userId });
    });
  }

  async changeRole(
    admin: MemberContext,
    userId: string,
    role: Role,
  ): Promise<void> {
    if (userId === admin.userId && role !== 'admin') {
      throw new BadRequestException('You cannot remove your own admin role');
    }
    await this.dataSource.transaction(async (manager) => {
      const members = await lockHousehold(manager, admin.householdId);
      const target = members.find((member) => member.userId === userId);
      if (!target) throw new NotFoundException();
      const admins = members.filter((member) => member.role === 'admin');
      if (target.role === 'admin' && role !== 'admin' && admins.length === 1) {
        throw new ConflictException('The last admin cannot be demoted');
      }
      await manager.update(MemberEntity, { userId }, { role });
    });
  }

  /**
   * The last admin may only leave once nobody else remains; the household is then deleted.
   * The client asks for confirmation before calling this.
   */
  async leave(user: MemberContext): Promise<void> {
    await this.dataSource.transaction((manager) =>
      this.leaveHousehold(manager, user),
    );
  }

  /** Leaves like `leave`, then deletes the user; their created data stays in the household. */
  async deleteAccount(user: AuthContext): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      if (user.householdId && user.role) {
        await this.leaveHousehold(manager, {
          ...user,
          householdId: user.householdId,
          role: user.role,
        });
      }
      await manager.query('DELETE FROM users WHERE id = $1', [user.userId]);
    });
  }

  private async leaveHousehold(
    manager: EntityManager,
    user: MemberContext,
  ): Promise<void> {
    const members = await lockHousehold(manager, user.householdId);
    const others = members.filter((member) => member.userId !== user.userId);
    const otherAdmins = others.filter((member) => member.role === 'admin');
    if (
      user.role === 'admin' &&
      otherAdmins.length === 0 &&
      others.length > 0
    ) {
      throw new ConflictException(
        'The last admin cannot leave while other members remain',
      );
    }
    if (others.length === 0) {
      await manager.delete(HouseholdEntity, { id: user.householdId });
    } else {
      await manager.delete(MemberEntity, { userId: user.userId });
    }
  }
}
