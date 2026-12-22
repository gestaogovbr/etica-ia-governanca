import { MigrationInterface, QueryRunner } from 'typeorm';
import { AIE_QUESTIONS } from './data/aie-content';

/**
 * Carrega as 92 questões do AIE-BR em "questions".
 *
 * Só insere. O índice IDX_9eb6109f2b2a7b5514e3392b0f sobre questions.code NÃO é
 * único, então ON CONFLICT não serve: a checagem é um SELECT por code e o INSERT
 * só acontece quando nada volta. Questão que já existe fica exatamente como está,
 * sem ter nenhum campo sobrescrito — inclusive "version", que é contador do banco
 * e cujo histórico em "questions_versions" continua coerente.
 *
 * Rodar duas vezes não duplica e não altera nada na segunda vez.
 *
 * Consequência em ambiente já populado: a migration não corrige divergência. Se
 * homologação tiver uma questão com o mesmo code e conteúdo antigo, ela permanece
 * antiga; e codes antigos que não estão mais nesta lista continuam lá.
 *
 * session_id é sempre resolvido pelo code da seção — nunca pelo id numérico do
 * export, que varia entre ambientes.
 *
 * down() não remove nada: este é conteúdo de base do qual os formulários
 * dependem, e apagar questões inviabilizaria avaliações já preenchidas.
 */
export class SeedAieQuestions1731544100000 implements MigrationInterface {
  name = 'SeedAieQuestions1731544100000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.info(
      JSON.stringify({
        _msg: 'Seeding AIE-BR questions',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
        questions: AIE_QUESTIONS.length,
      }),
    );

    // Resolve os ids das seções pelo code, de uma vez.
    const sectionCodes = [...new Set(AIE_QUESTIONS.map((q) => q.session_code))];
    const sectionRows: Array<{ id: number; code: string }> =
      await queryRunner.query(
        `SELECT "id", "code" FROM "sessions" WHERE "code" = ANY($1::varchar[])`,
        [sectionCodes],
      );
    const sectionIdByCode = new Map(sectionRows.map((r) => [r.code, r.id]));

    const missing = sectionCodes.filter((c) => !sectionIdByCode.has(c));
    if (missing.length) {
      throw new Error(
        `${this.name}: seções ausentes em "sessions" (rode SeedAieSections1731544000000 antes): ${missing.join(', ')}`,
      );
    }

    let created = 0;
    const skipped: string[] = [];

    for (const question of AIE_QUESTIONS) {
      const existing: Array<{ id: number }> = await queryRunner.query(
        `SELECT "id" FROM "questions" WHERE "code" = $1 LIMIT 1`,
        [question.code],
      );

      if (existing.length > 0) {
        skipped.push(question.code);
        continue;
      }

      await queryRunner.query(
        `
        INSERT INTO "questions"
          ("session_id", "text", "type", "weights", "options", "is_critical",
           "active", "order", "conditional_field", "conditional_value",
           "actors", "code", "version", "date_created", "date_updated")
        VALUES
          ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11::jsonb, $12, $13, now(), now())
      `,
        [
          sectionIdByCode.get(question.session_code),
          question.text,
          question.type,
          question.weights,
          JSON.stringify(question.options ?? []),
          question.is_critical,
          question.active,
          question.order,
          question.conditional_field,
          question.conditional_value,
          JSON.stringify(question.actors ?? []),
          question.code,
          question.version,
        ],
      );
      created += 1;
    }

    if (skipped.length > 0) {
      console.warn(
        JSON.stringify({
          _msg: 'Questions already present were left untouched',
          level: 'warn',
          component: 'typeorm-migration',
          migration: this.name,
          codes: skipped,
        }),
      );
    }

    await queryRunner.query(`
      SELECT setval(
        pg_get_serial_sequence('questions', 'id'),
        GREATEST((SELECT COALESCE(MAX(id), 1) FROM "questions"), 1),
        true
      )
    `);

    console.info(
      JSON.stringify({
        _msg: 'AIE-BR questions seeded',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
        created,
        skipped: skipped.length,
      }),
    );
  }

  public async down(): Promise<void> {
    // Intencionalmente vazio. Ver o comentário da classe.
    console.info(
      JSON.stringify({
        _msg: 'Down is a no-op: AIE-BR questions are base content and are kept',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
      }),
    );
  }
}
