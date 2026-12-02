import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource } from 'typeorm';
import { Me, Role } from '@paratus/shared';
import { AuthContext } from './auth-context';
import { SessionEntity, UserEntity } from './auth.entities';

const hash = (token: string) =>
  createHash('sha256').update(token).digest('hex');

interface ContextRow {
  user_id: string;
  display_name: string;
  household_id: string | null;
  role: Role | null;
}

/** Session handling. The Google/better-auth integration replaces `createDevSession` and `authenticate`. */
@Injectable()
export class AuthService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async createDevSession(displayName: string): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.dataSource.transaction(async (manager) => {
      const user = await manager.save(UserEntity, { displayName });
      await manager.insert(SessionEntity, {
        tokenHash: hash(token),
        userId: user.id,
      });
    });
    return token;
  }

  async authenticate(token: string): Promise<AuthContext | null> {
    const rows: ContextRow[] = await this.dataSource.query(
      `SELECT u.id AS user_id, u.display_name, m.household_id, m.role
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         LEFT JOIN household_members m ON m.user_id = u.id
        WHERE s.token_hash = $1`,
      [hash(token)],
    );
    const row = rows[0];
    return row
      ? {
          userId: row.user_id,
          displayName: row.display_name,
          householdId: row.household_id,
          role: row.role,
        }
      : null;
  }

  toMe(context: AuthContext): Me {
    return {
      id: context.userId,
      displayName: context.displayName,
      householdId: context.householdId,
      role: context.role,
    };
  }
}
