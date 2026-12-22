import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Cada resposta passa a registrar a versão da questão contra a qual foi dada.
 * Linhas anteriores ficam com NULL (versão desconhecida, tratada como a atual);
 * não há backfill porque `questions.date_updated` não marca versão de forma confiável.
 */
export class AddQuestionVersionToResponseAnswers1731544300000
  implements MigrationInterface
{
  name = 'AddQuestionVersionToResponseAnswers1731544300000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "response_answers" ADD COLUMN IF NOT EXISTS "question_version" integer`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "response_answers" DROP COLUMN IF EXISTS "question_version"`,
    );
  }
}
