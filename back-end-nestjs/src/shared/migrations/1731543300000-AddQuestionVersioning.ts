import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddQuestionVersioning1731543300000 implements MigrationInterface {
  name = 'AddQuestionVersioning1731543300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "questions" ADD COLUMN IF NOT EXISTS "version" integer NOT NULL DEFAULT 1`,
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "questions_versions" (
        "id" SERIAL NOT NULL,
        "version" integer NOT NULL DEFAULT 1,
        "code" character varying(120) NOT NULL,
        "text" text NOT NULL,
        "type" character varying(30) NOT NULL,
        "weights" numeric(10,2) NOT NULL DEFAULT 1,
        "options" jsonb,
        "is_critical" boolean NOT NULL DEFAULT false,
        "active" boolean NOT NULL DEFAULT true,
        "order" integer NOT NULL DEFAULT 0,
        "conditional_field" character varying(120),
        "conditional_value" character varying(250),
        "actors" jsonb,
        "date_created" TIMESTAMP,
        "date_updated" TIMESTAMP,
        "question_id" integer,
        "session_id" integer,
        CONSTRAINT "PK_874d9714371604bee5046db9c6b" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_c109a770283a42b47ea8c3e7e3" ON "questions_versions" ("version")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_3d83623eb50abe6b725c7765da" ON "questions_versions" ("code")`,
    );

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_e4a0e5803bb707ea81e7c5c69c8'
        ) THEN
          ALTER TABLE "questions_versions"
          ADD CONSTRAINT "FK_e4a0e5803bb707ea81e7c5c69c8"
          FOREIGN KEY ("question_id")
          REFERENCES "questions"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_24d00a590969c54a548f42b75e7'
        ) THEN
          ALTER TABLE "questions_versions"
          ADD CONSTRAINT "FK_24d00a590969c54a548f42b75e7"
          FOREIGN KEY ("session_id")
          REFERENCES "sessions"("id")
          ON DELETE SET NULL ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "questions_versions" DROP CONSTRAINT IF EXISTS "FK_24d00a590969c54a548f42b75e7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "questions_versions" DROP CONSTRAINT IF EXISTS "FK_e4a0e5803bb707ea81e7c5c69c8"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_3d83623eb50abe6b725c7765da"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "public"."IDX_c109a770283a42b47ea8c3e7e3"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "questions_versions"`);
    await queryRunner.query(
      `ALTER TABLE "questions" DROP COLUMN IF EXISTS "version"`,
    );
  }
}
