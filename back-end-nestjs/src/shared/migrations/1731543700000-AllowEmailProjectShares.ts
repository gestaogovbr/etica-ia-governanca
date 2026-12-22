import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowEmailProjectShares1731543700000
  implements MigrationInterface
{
  name = 'AllowEmailProjectShares1731543700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "project_shared_users"
      ALTER COLUMN "social_number" TYPE character varying(150)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "project_shared_users"
      ALTER COLUMN "social_number" TYPE character varying(14)
    `);
  }
}
