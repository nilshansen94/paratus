import {MigrationInterface, QueryRunner} from 'typeorm';

/**
 * User-defined, flat product categories per household. The assignment is a
 * separate table because global products are shared between households.
 */
export class ProductCategories1764500000000 implements MigrationInterface {
  name = 'ProductCategories1764500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE product_categories (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        name text NOT NULL
      );
      CREATE UNIQUE INDEX product_categories_name_idx ON product_categories (household_id, lower(name));
      CREATE TABLE product_category_assignments (
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        category_id uuid NOT NULL REFERENCES product_categories(id) ON DELETE CASCADE,
        PRIMARY KEY (household_id, product_id)
      );
      CREATE INDEX product_category_assignments_category_idx ON product_category_assignments (category_id);
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE product_category_assignments, product_categories`,
    );
  }
}
