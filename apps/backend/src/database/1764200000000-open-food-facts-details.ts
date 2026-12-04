import { MigrationInterface, QueryRunner } from 'typeorm';

/** Open Food Facts details on products and one global catalogue entry per scanned barcode. */
export class OpenFoodFactsDetails1764200000000 implements MigrationInterface {
  name = 'OpenFoodFactsDetails1764200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE products
        ADD COLUMN brand text,
        ADD COLUMN quantity_text text,
        ADD COLUMN ingredients text,
        ADD COLUMN nutri_score text CHECK (nutri_score IN ('a', 'b', 'c', 'd', 'e')),
        ADD COLUMN allergens jsonb;
      CREATE UNIQUE INDEX products_off_barcode_idx ON products (barcode)
        WHERE source = 'open-food-facts' AND scope = 'global';
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX products_off_barcode_idx;
      ALTER TABLE products
        DROP COLUMN brand, DROP COLUMN quantity_text, DROP COLUMN ingredients,
        DROP COLUMN nutri_score, DROP COLUMN allergens;
    `);
  }
}
