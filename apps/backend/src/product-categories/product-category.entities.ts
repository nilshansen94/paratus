import {Column, Entity, PrimaryColumn, PrimaryGeneratedColumn} from 'typeorm';

@Entity('product_categories')
export class ProductCategoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({type: 'uuid', name: 'household_id'})
  householdId!: string;

  @Column({type: 'text'})
  name!: string;
}

/** A product has at most one category per household. */
@Entity('product_category_assignments')
export class ProductCategoryAssignmentEntity {
  @PrimaryColumn({type: 'uuid', name: 'household_id'})
  householdId!: string;

  @PrimaryColumn({type: 'uuid', name: 'product_id'})
  productId!: string;

  @Column({type: 'uuid', name: 'category_id'})
  categoryId!: string;
}
