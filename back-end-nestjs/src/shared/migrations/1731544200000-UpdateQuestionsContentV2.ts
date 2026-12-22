import { MigrationInterface, QueryRunner } from 'typeorm';
import { AIE_QUESTIONS_V2 } from './data/aie-content-v2';

/**
 * Versão 2 do conteúdo das questões (revisão Camila + "Solução/Ferramenta" -> "sistema de IA"
 * + mudanças estruturais). NÃO é insert-only: atualiza as linhas vivas por `code`.
 *
 * Idempotência/segurança: para cada questão do grupo v2, só atualiza quando a linha viva ainda
 * está na versão anterior (`version = 1`). Onde já foi editada (DTH/produção com version > 1),
 * pula — nada é sobrescrito. Preserva o estado anterior em `questions_versions` (padrão de
 * `updateWithVersioning`) e sobe `version` para 2.
 *
 * Roda depois dos seeds (1731544000000/1731544100000): em base nova o seed insere o v1 e esta
 * migration sobe para v2, deixando base nova e existente iguais.
 */
export class UpdateQuestionsContentV21731544200000
  implements MigrationInterface
{
  name = 'UpdateQuestionsContentV21731544200000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const q of AIE_QUESTIONS_V2) {
      const rows: Array<{ id: number; version: number }> =
        await queryRunner.query(
          `SELECT id, version FROM "questions" WHERE "code" = $1 LIMIT 1`,
          [q.code],
        );
      if (!rows.length) continue;
      const id = rows[0].id;
      if (Number(rows[0].version) !== 1) continue;

      // 1) snapshot da linha atual (v1) em questions_versions
      await queryRunner.query(
        `INSERT INTO "questions_versions"
           ("version", "code", "text", "type", "weights", "options", "is_critical", "active",
            "order", "conditional_field", "conditional_value", "actors", "date_created",
            "date_updated", "question_id", "session_id")
         SELECT "version", "code", "text", "type", "weights", "options", "is_critical", "active",
            "order", "conditional_field", "conditional_value", "actors", "date_created",
            "date_updated", "id", "session_id"
         FROM "questions" WHERE "id" = $1`,
        [id],
      );

      // 2) atualiza a linha viva para o conteúdo v2 e sobe a versão
      await queryRunner.query(
        `UPDATE "questions" SET
           "text" = $2,
           "type" = $3,
           "weights" = $4,
           "options" = $5::jsonb,
           "is_critical" = $6,
           "actors" = $7::jsonb,
           "conditional_field" = $8,
           "conditional_value" = $9,
           "order" = $10,
           "version" = "version" + 1,
           "date_updated" = now()
         WHERE "id" = $1`,
        [
          id,
          q.text,
          q.type,
          q.weights,
          JSON.stringify(q.options),
          q.is_critical,
          JSON.stringify(q.actors ?? []),
          q.conditional_field ?? null,
          q.conditional_value ?? null,
          q.order,
        ],
      );
    }
  }

  public async down(): Promise<void> {
    // No-op: revisão de conteúdo (v2) não é revertida automaticamente. O estado v1 continua
    // disponível em questions_versions para consulta/auditoria.
  }
}
