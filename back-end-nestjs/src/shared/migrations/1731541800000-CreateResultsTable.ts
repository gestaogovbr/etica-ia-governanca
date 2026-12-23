import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateResultsTable1731541800000 implements MigrationInterface {
  name = 'CreateResultsTable1731541800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "results" (
        "id" SERIAL NOT NULL,
        "summary" jsonb NOT NULL,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "response_id" integer,
        "project_id" integer,
        CONSTRAINT "PK_e8f2a9191c61c15b627c117a678" PRIMARY KEY ("id"),
        CONSTRAINT "REL_5995cfce208a51976ff45e181f" UNIQUE ("response_id")
      )
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_5995cfce208a51976ff45e181f7'
        ) THEN
          ALTER TABLE "results"
          ADD CONSTRAINT "FK_5995cfce208a51976ff45e181f7"
          FOREIGN KEY ("response_id")
          REFERENCES "responses"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_7e8bceb6cb81ddfb481055371db'
        ) THEN
          ALTER TABLE "results"
          ADD CONSTRAINT "FK_7e8bceb6cb81ddfb481055371db"
          FOREIGN KEY ("project_id")
          REFERENCES "projects"("id")
          ON DELETE CASCADE ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "results" DROP CONSTRAINT IF EXISTS "FK_7e8bceb6cb81ddfb481055371db"`,
    );
    await queryRunner.query(
      `ALTER TABLE "results" DROP CONSTRAINT IF EXISTS "FK_5995cfce208a51976ff45e181f7"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "results"`);
  }
}
