import { MigrationInterface, QueryRunner } from 'typeorm';

/** Household copies of global products: source `override`, one per household and barcode. */
export class ProductOverride1764700000000 implements MigrationInterface {
  name = 'ProductOverride1764700000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE products DROP CONSTRAINT products_source_check;
      ALTER TABLE products ADD CONSTRAINT products_source_check
        CHECK (source IN ('open-food-facts', 'manual', 'override'));
      CREATE UNIQUE INDEX products_override_barcode_idx ON products (household_id, barcode)
        WHERE source = 'override' AND barcode IS NOT NULL;
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX products_override_barcode_idx;
      UPDATE products SET source = 'manual' WHERE source = 'override';
      ALTER TABLE products DROP CONSTRAINT products_source_check;
      ALTER TABLE products ADD CONSTRAINT products_source_check
        CHECK (source IN ('open-food-facts', 'manual'));
    `);
  }
}
