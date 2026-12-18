import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Role } from '@paratus/shared';

@Entity('households')
export class HouseholdEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  name!: string;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}

/** `user_id` is the primary key: a user belongs to exactly one household. */
@Entity('household_members')
export class MemberEntity {
  @PrimaryColumn({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @Column({ type: 'text' })
  role!: Role;

  @CreateDateColumn({ type: 'timestamptz', name: 'joined_at' })
  joinedAt!: Date;
}

@Entity('invites')
export class InviteEntity {
  @PrimaryColumn({ type: 'text' })
  token!: string;

  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  /** Last valid day (`YYYY-MM-DD`). */
  @Column({ type: 'date', name: 'valid_until' })
  validUntil!: string;

  @Column({ type: 'uuid', name: 'created_by', nullable: true })
  createdBy!: string | null;
}
