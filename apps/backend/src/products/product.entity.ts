import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ProductScope, ProductSource, Unit } from '@paratus/shared';

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text', nullable: true })
  barcode!: string | null;

  @Column({ type: 'text' })
  name!: string;

  @Column({ type: 'text' })
  unit!: Unit;

  @Column({ type: 'text', nullable: true })
  category!: string | null;

  @Column({ type: 'text' })
  scope!: ProductScope;

  /** Set for household-private products only. */
  @Column({ type: 'uuid', name: 'household_id', nullable: true })
  householdId!: string | null;

  @Column({ type: 'text' })
  source!: ProductSource;

  /** Anonymized (null) when the creator's account is deleted. */
  @Column({ type: 'uuid', name: 'created_by', nullable: true })
  createdBy!: string | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt!: Date;
}
