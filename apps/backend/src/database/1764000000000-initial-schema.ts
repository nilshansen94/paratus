import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764000000000 implements MigrationInterface {
  name = 'InitialSchema1764000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE users (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        display_name text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE sessions (
        token_hash text PRIMARY KEY,
        user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE households (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        name text NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE household_members (
        user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        role text NOT NULL CHECK (role IN ('admin', 'member')),
        joined_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE INDEX household_members_household_idx ON household_members (household_id);
      CREATE TABLE invites (
        token text PRIMARY KEY,
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        valid_until date NOT NULL,
        created_by uuid REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE INDEX invites_household_idx ON invites (household_id);
      CREATE TABLE storage_locations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        name text NOT NULL
      );
      CREATE UNIQUE INDEX storage_locations_name_idx ON storage_locations (household_id, lower(name));
      CREATE TABLE products (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        barcode text,
        name text NOT NULL,
        unit text NOT NULL CHECK (unit IN ('g', 'kg', 'ml', 'l', 'pack')),
        category text,
        scope text NOT NULL CHECK (scope IN ('global', 'household')),
        household_id uuid REFERENCES households(id) ON DELETE CASCADE,
        source text NOT NULL CHECK (source IN ('open-food-facts', 'manual')),
        created_by uuid REFERENCES users(id) ON DELETE SET NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        CHECK ((scope = 'household') = (household_id IS NOT NULL))
      );
      CREATE INDEX products_barcode_idx ON products (barcode) WHERE barcode IS NOT NULL;
      CREATE TABLE stock_batches (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
        product_id uuid NOT NULL REFERENCES products(id),
        location_id uuid NOT NULL REFERENCES storage_locations(id),
        expiry_date date NOT NULL,
        quantity integer NOT NULL CHECK (quantity >= 0),
        created_by uuid REFERENCES users(id) ON DELETE SET NULL,
        UNIQUE (household_id, product_id, location_id, expiry_date)
      );
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP TABLE stock_batches, products, storage_locations, invites,
        household_members, households, sessions, users;
    `);
  }
}
