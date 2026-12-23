import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProjectOwnerAndShares1731540600000
  implements MigrationInterface
{
  name = 'AddProjectOwnerAndShares1731540600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "projects" ADD COLUMN IF NOT EXISTS "owner_id" integer`,
    );
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'FK_b1bd2fbf5d0ef67319c91acb5cf'
        ) THEN
          ALTER TABLE "projects"
          ADD CONSTRAINT "FK_b1bd2fbf5d0ef67319c91acb5cf"
          FOREIGN KEY ("owner_id")
          REFERENCES "administradores"("id")
          ON DELETE NO ACTION ON UPDATE NO ACTION;
        END IF;
      END
      $$;
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "project_shared_users" (
        "id" SERIAL NOT NULL,
        "social_number" character varying(150) NOT NULL,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "project_id" integer,
        CONSTRAINT "PK_03a2c8ae6d4d518e6fbb29eafe2" PRIMARY KEY ("id"),
        CONSTRAINT "FK_5e9962de7315527b5809fa7640c" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "project_shared_users"');
    await queryRunner.query(
      `ALTER TABLE "projects" DROP CONSTRAINT IF EXISTS "FK_b1bd2fbf5d0ef67319c91acb5cf"`,
    );
    await queryRunner.query(
      `ALTER TABLE "projects" DROP COLUMN IF EXISTS "owner_id"`,
    );
  }
}
