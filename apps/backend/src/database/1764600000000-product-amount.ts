import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Content of one package in the product's unit; the basis for category totals.
 * Backfilled from the Open Food Facts quantity text where it parses.
 */
export class ProductAmount1764600000000 implements MigrationInterface {
  name = 'ProductAmount1764600000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE products ADD COLUMN amount numeric(12,3)`,
    );
    // "450 g", "1,5 l", "4 x 125 g": parsed like parseQuantity, converted to the stored unit.
    await queryRunner.query(`
      WITH parsed AS (
        SELECT
          id,
          unit,
          COALESCE(m[1], '1')::numeric
            * replace(m[2], ',', '.')::numeric
            * CASE lower(m[3]) WHEN 'kg' THEN 1000 WHEN 'g' THEN 1 WHEN 'l' THEN 1000 WHEN 'ml' THEN 1 WHEN 'cl' THEN 10 WHEN 'dl' THEN 100 END AS base,
          CASE WHEN lower(m[3]) IN ('kg', 'g') THEN 'mass' ELSE 'volume' END AS kind
        FROM (
          SELECT id, unit, regexp_match(quantity_text, '(?:(\\d+)\\s*[x×]\\s*)?(\\d+(?:[.,]\\d+)?)\\s*(kg|g|ml|cl|dl|l)\\y', 'i') AS m
          FROM products
          WHERE quantity_text IS NOT NULL
        ) matched
        WHERE m IS NOT NULL
      )
      UPDATE products p
      SET amount = round(
        parsed.base / CASE p.unit WHEN 'kg' THEN 1000 WHEN 'l' THEN 1000 ELSE 1 END, 3)
      FROM parsed
      WHERE p.id = parsed.id
        AND p.unit IN ('g', 'kg', 'ml', 'l')
        AND (p.unit IN ('g', 'kg')) = (parsed.kind = 'mass')
        AND parsed.base > 0
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE products DROP COLUMN amount`);
  }
}
