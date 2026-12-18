import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('storage_locations')
export class StorageLocationEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'household_id' })
  householdId!: string;

  @Column({ type: 'text' })
  name!: string;
}
