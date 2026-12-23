import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * - ethical_principles deixa de ser obrigatório (campo informativo; não aparece
 *   mais no relatório de resultado).
 * - learning_resources (jsonb): trilhas/recursos de apoio exibidos no resultado
 *   para a seção — [{ text, url?, max_percentage? }].
 */
export class SessionLearningResourcesOptionalEthics1731543800000
  implements MigrationInterface
{
  name = 'SessionLearningResourcesOptionalEthics1731543800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" ALTER COLUMN "ethical_principles" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ADD COLUMN IF NOT EXISTS "learning_resources" jsonb`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "sessions" DROP COLUMN IF EXISTS "learning_resources"`,
    );
    await queryRunner.query(
      `UPDATE "sessions" SET "ethical_principles" = '' WHERE "ethical_principles" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "sessions" ALTER COLUMN "ethical_principles" SET NOT NULL`,
    );
  }
}
