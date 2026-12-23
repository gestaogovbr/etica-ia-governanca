import { MigrationInterface, QueryRunner } from 'typeorm';
import { AIE_SECTIONS } from './data/aie-content';

/**
 * Carrega as 28 seções do AIE-BR em "sessions".
 *
 * Só insere. ON CONFLICT ("code") DO NOTHING, apoiado no índice único
 * IDX_284f9d463eabac923884ec4a86: seção que já existe fica exatamente como está,
 * sem ter nenhum campo sobrescrito. Rodar duas vezes não duplica e não altera nada
 * na segunda vez.
 *
 * Consequência em ambiente já populado: a migration não corrige divergência. Se
 * homologação tiver uma seção com o mesmo code e conteúdo antigo, ela permanece
 * antiga; e codes antigos que não estão mais nesta lista continuam lá, ao lado
 * dos novos.
 *
 * classification_profile_id é resolvido pelo profile_key 'DEFAULT' em vez de vir
 * com o id numérico fixo do export — o SERIAL de classification_profiles pode não
 * ser o mesmo em cada ambiente.
 *
 * down() não remove nada: este é conteúdo de base do qual os formulários
 * dependem, e apagá-lo derrubaria junto as questões (FK ON DELETE CASCADE) e
 * inviabilizaria avaliações já preenchidas.
 */
export class SeedAieSections1731544000000 implements MigrationInterface {
  name = 'SeedAieSections1731544000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.info(
      JSON.stringify({
        _msg: 'Seeding AIE-BR sections',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
        sections: AIE_SECTIONS.length,
      }),
    );

    // O id do perfil padrão vem do banco, não do export.
    const profileRows: Array<{ id: number }> = await queryRunner.query(
      `SELECT "id" FROM "classification_profiles" WHERE "profile_key" = 'DEFAULT' LIMIT 1`,
    );
    const defaultProfileId = profileRows?.[0]?.id ?? null;
    if (defaultProfileId === null) {
      console.warn(
        JSON.stringify({
          _msg: 'No DEFAULT classification profile found; sections will be seeded without one',
          level: 'warn',
          component: 'typeorm-migration',
          migration: this.name,
        }),
      );
    }

    let created = 0;
    const skipped: string[] = [];

    for (const section of AIE_SECTIONS) {
      const rows: Array<{ id: number }> = await queryRunner.query(
        `
        INSERT INTO "sessions"
          ("code", "name", "description", "priority", "ethical_principles",
           "active", "is_triage", "is_testing", "next_session_code",
           "triage_config", "classification_profile_id", "learning_resources",
           "date_created", "date_updated")
        VALUES
          ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12::jsonb, now(), now())
        ON CONFLICT ("code") DO NOTHING
        RETURNING "id"
      `,
        [
          section.code,
          section.name,
          section.description,
          section.priority,
          section.ethical_principles,
          section.active,
          section.is_triage,
          section.is_testing,
          section.next_session_code,
          section.triage_config ? JSON.stringify(section.triage_config) : null,
          section.classification_profile_id === null ? null : defaultProfileId,
          section.learning_resources?.length
            ? JSON.stringify(section.learning_resources)
            : null,
        ],
      );

      if (rows.length > 0) {
        created += 1;
      } else {
        skipped.push(section.code);
      }
    }

    if (skipped.length > 0) {
      console.warn(
        JSON.stringify({
          _msg: 'Sections already present were left untouched',
          level: 'warn',
          component: 'typeorm-migration',
          migration: this.name,
          codes: skipped,
        }),
      );
    }

    await queryRunner.query(`
      SELECT setval(
        pg_get_serial_sequence('sessions', 'id'),
        GREATEST((SELECT COALESCE(MAX(id), 1) FROM "sessions"), 1),
        true
      )
    `);

    console.info(
      JSON.stringify({
        _msg: 'AIE-BR sections seeded',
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
        _msg: 'Down is a no-op: AIE-BR sections are base content and are kept',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
      }),
    );
  }
}
