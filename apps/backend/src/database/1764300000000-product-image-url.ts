import { MigrationInterface, QueryRunner } from 'typeorm';

/** Open Food Facts front image URL of a product. */
export class ProductImageUrl1764300000000 implements MigrationInterface {
  name = 'ProductImageUrl1764300000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE products ADD COLUMN image_url text`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE products DROP COLUMN image_url`);
  }
}
