import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddClassificationProfiles1731543600000
  implements MigrationInterface
{
  name = 'AddClassificationProfiles1731543600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "classification_profiles" (
        "id" SERIAL NOT NULL,
        "profile_key" character varying(60) NOT NULL,
        "name" character varying(120) NOT NULL,
        "description" text,
        "active" boolean NOT NULL DEFAULT true,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_classification_profiles" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_classification_profiles_key" UNIQUE ("profile_key")
      )
    `);

    await queryRunner.query(`
      INSERT INTO "classification_profiles"
        (profile_key, name, description, active)
      VALUES
        ('DEFAULT', 'Classificacao Padrao', 'Perfil criado automaticamente a partir das classificacoes existentes.', true)
      ON CONFLICT (profile_key) DO NOTHING
    `);

    await queryRunner.query(`
      ALTER TABLE "classification_levels"
      ADD COLUMN IF NOT EXISTS "classification_profile_id" integer
    `);

    await queryRunner.query(`
      UPDATE "classification_levels"
      SET "classification_profile_id" = (
        SELECT id FROM "classification_profiles" WHERE profile_key = 'DEFAULT' LIMIT 1
      )
      WHERE "classification_profile_id" IS NULL
        OR NOT EXISTS (
          SELECT 1
          FROM "classification_profiles"
          WHERE "classification_profiles"."id" = "classification_levels"."classification_profile_id"
        )
    `);

    await queryRunner.query(`
      ALTER TABLE "sessions"
      ADD COLUMN IF NOT EXISTS "classification_profile_id" integer
    `);

    await queryRunner.query(`
      UPDATE "sessions"
      SET "classification_profile_id" = (
        SELECT id FROM "classification_profiles" WHERE profile_key = 'DEFAULT' LIMIT 1
      )
      WHERE "is_triage" = true
        AND (
          "classification_profile_id" IS NULL
          OR NOT EXISTS (
            SELECT 1
            FROM "classification_profiles"
            WHERE "classification_profiles"."id" = "sessions"."classification_profile_id"
          )
        )
    `);

    await queryRunner.query(`
      WITH duplicated_levels AS (
        SELECT
          id,
          row_number() OVER (
            PARTITION BY classification_profile_id, level_key
            ORDER BY id
          ) AS duplicate_position
        FROM "classification_levels"
        WHERE classification_profile_id IS NOT NULL
      )
      UPDATE "classification_levels" level
      SET
        "level_key" = LEFT(
          level."level_key",
          GREATEST(1, 59 - LENGTH(level."id"::text))
        ) || '_' || level."id",
        "date_updated" = now()
      FROM duplicated_levels duplicate
      WHERE duplicate.id = level.id
        AND duplicate.duplicate_position > 1
    `);

    await queryRunner.query(`
      DO $$
      DECLARE
        constraint_record record;
      BEGIN
        FOR constraint_record IN
          SELECT c.conname
          FROM pg_constraint c
          JOIN pg_class t ON t.oid = c.conrelid
          JOIN pg_namespace n ON n.oid = t.relnamespace
          WHERE t.relname = 'classification_levels'
            AND n.nspname = 'public'
            AND c.contype = 'u'
            AND pg_get_constraintdef(c.oid) = 'UNIQUE (level_key)'
        LOOP
          EXECUTE format('ALTER TABLE "classification_levels" DROP CONSTRAINT IF EXISTS %I', constraint_record.conname);
        END LOOP;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_classification_levels_profile'
        ) THEN
          ALTER TABLE "classification_levels"
          ADD CONSTRAINT "FK_classification_levels_profile"
          FOREIGN KEY ("classification_profile_id")
          REFERENCES "classification_profiles"("id")
          ON DELETE CASCADE;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'UQ_classification_levels_profile_key'
        ) THEN
          ALTER TABLE "classification_levels"
          ADD CONSTRAINT "UQ_classification_levels_profile_key"
          UNIQUE ("classification_profile_id", "level_key");
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_sessions_classification_profile'
        ) THEN
          ALTER TABLE "sessions"
          ADD CONSTRAINT "FK_sessions_classification_profile"
          FOREIGN KEY ("classification_profile_id")
          REFERENCES "classification_profiles"("id")
          ON DELETE SET NULL;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "sessions"
      DROP CONSTRAINT IF EXISTS "FK_sessions_classification_profile"
    `);
    await queryRunner.query(`
      ALTER TABLE "classification_levels"
      DROP CONSTRAINT IF EXISTS "UQ_classification_levels_profile_key"
    `);
    await queryRunner.query(`
      ALTER TABLE "classification_levels"
      DROP CONSTRAINT IF EXISTS "FK_classification_levels_profile"
    `);
    await queryRunner.query(`
      ALTER TABLE "sessions"
      DROP COLUMN IF EXISTS "classification_profile_id"
    `);
    await queryRunner.query(`
      ALTER TABLE "classification_levels"
      DROP COLUMN IF EXISTS "classification_profile_id"
    `);
    await queryRunner.query('DROP TABLE IF EXISTS "classification_profiles"');
  }
}
