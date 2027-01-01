import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { NutriScore, ProductScope, ProductSource, Unit } from '@paratus/shared';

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

  /** Content of one package in `unit`; null for packs and legacy products. */
  @Column({
    type: 'numeric',
    precision: 12,
    scale: 3,
    nullable: true,
    transformer: {
      to: (value: number | null) => value,
      from: (value: string | null) => (value === null ? null : Number(value)),
    },
  })
  amount!: number | null;

  @Column({ type: 'text', nullable: true })
  category!: string | null;

  /** Open Food Facts details; null for manual products. */
  @Column({ type: 'text', nullable: true })
  brand!: string | null;

  @Column({ type: 'text', name: 'quantity_text', nullable: true })
  quantityText!: string | null;

  @Column({ type: 'text', nullable: true })
  ingredients!: string | null;

  @Column({ type: 'text', name: 'nutri_score', nullable: true })
  nutriScore!: NutriScore | null;

  @Column({ type: 'jsonb', nullable: true })
  allergens!: string[] | null;

  @Column({ type: 'text', name: 'image_url', nullable: true })
  imageUrl!: string | null;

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
