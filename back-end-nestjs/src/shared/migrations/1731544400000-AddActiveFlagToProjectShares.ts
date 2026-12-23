import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Compartilhamentos de projeto passam a ter exclusão lógica (active = false) em vez de
 * remoção física, preservando o histórico de quem foi convidado.
 */
export class AddActiveFlagToProjectShares1731544400000
  implements MigrationInterface
{
  name = 'AddActiveFlagToProjectShares1731544400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_shared_users" ADD COLUMN IF NOT EXISTS "active" boolean NOT NULL DEFAULT true`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "project_shared_users" DROP COLUMN IF EXISTS "active"`,
    );
  }
}
