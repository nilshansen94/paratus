import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('stock_batches')
export class StockBatchEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @Column({ type: 'uuid', name: 'product_id' })
  productId!: string;

  @Column({ type: 'uuid', name: 'location_id' })
  locationId!: string;

  /** Calendar date (`YYYY-MM-DD`), no timezone. */
  @Column({ type: 'date', name: 'expiry_date' })
  expiryDate!: string;

  @Column({ type: 'integer' })
  quantity!: number;

  @Column({ type: 'uuid', name: 'created_by', nullable: true })
  createdBy!: string | null;
}
