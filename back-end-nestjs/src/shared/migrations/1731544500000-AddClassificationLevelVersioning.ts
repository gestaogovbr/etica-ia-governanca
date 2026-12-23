import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Níveis de classificação passam a ter versão (retrato da linha anterior em
 * classification_levels_versions a cada alteração de conteúdo) e exclusão lógica
 * (active = false). Mesmo padrão de questions/questions_versions.
 */
export class AddClassificationLevelVersioning1731544500000
  implements MigrationInterface
{
  name = 'AddClassificationLevelVersioning1731544500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "classification_levels" ADD COLUMN IF NOT EXISTS "version" integer NOT NULL DEFAULT 1`,
    );
    await queryRunner.query(
      `ALTER TABLE "classification_levels" ADD COLUMN IF NOT EXISTS "active" boolean NOT NULL DEFAULT true`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "classification_levels_versions" (
        "id" SERIAL NOT NULL,
        "version" integer NOT NULL DEFAULT 1,
        "classification_profile_id" integer,
        "level_key" character varying(60) NOT NULL,
        "display_order" integer NOT NULL DEFAULT 0,
        "title" character varying(120) NOT NULL,
        "subtitle" character varying(120) NOT NULL,
        "description" text NOT NULL,
        "advice" text NOT NULL,
        "max_score" numeric(10,2),
        "max_percentage" numeric(10,2),
        "critical_trigger_threshold" integer,
        "active" boolean NOT NULL DEFAULT true,
        "date_created" TIMESTAMP,
        "date_updated" TIMESTAMP,
        "level_id" integer,
        CONSTRAINT "PK_classification_levels_versions" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_classification_levels_versions_version" ON "classification_levels_versions" ("version")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_classification_levels_versions_level_key" ON "classification_levels_versions" ("level_key")`,
    );

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_classification_levels_versions_level'
        ) THEN
          ALTER TABLE "classification_levels_versions"
          ADD CONSTRAINT "FK_classification_levels_versions_level"
          FOREIGN KEY ("level_id")
          REFERENCES "classification_levels"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "classification_levels_versions" DROP CONSTRAINT IF EXISTS "FK_classification_levels_versions_level"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_classification_levels_versions_level_key"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_classification_levels_versions_version"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS "classification_levels_versions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "classification_levels" DROP COLUMN IF EXISTS "active"`,
    );
    await queryRunner.query(
      `ALTER TABLE "classification_levels" DROP COLUMN IF EXISTS "version"`,
    );
  }
}
