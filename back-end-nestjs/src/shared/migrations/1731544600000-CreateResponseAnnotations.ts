import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Anotações por questão de uma avaliação, em threads de um nível (parent_id aponta
 * para a raiz). Registro imutável: a única alteração é a resolução da raiz
 * (resolved_at/resolved_by), que resolve o thread inteiro (exclusão lógica).
 * Ficam fora de results.summary, que continua imutável.
 */
export class CreateResponseAnnotations1731544600000 implements MigrationInterface {
  name = 'CreateResponseAnnotations1731544600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "response_annotations" (
        "id" SERIAL NOT NULL,
        "response_id" integer NOT NULL,
        "question_id" integer NOT NULL,
        "question_version" integer NOT NULL,
        "parent_id" integer,
        "text" text NOT NULL DEFAULT '',
        "links" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "mentions" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "author_id" integer,
        "resolved_at" TIMESTAMP,
        "resolved_by" integer,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_response_annotations" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_response_annotations_text_len" CHECK (char_length("text") <= 4000),
        CONSTRAINT "CHK_response_annotations_links_len" CHECK (jsonb_array_length("links") <= 10),
        CONSTRAINT "CHK_response_annotations_not_empty" CHECK ("text" <> '' OR jsonb_array_length("links") > 0),
        CONSTRAINT "CHK_response_annotations_resolve_root" CHECK ("parent_id" IS NULL OR "resolved_at" IS NULL)
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_response_annotations_response_question" ON "response_annotations" ("response_id", "question_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_response_annotations_parent" ON "response_annotations" ("parent_id")`,
    );

    const foreignKeys: Array<[string, string, string, string]> = [
      ['FK_response_annotations_response', 'response_id', 'responses', 'CASCADE'],
      ['FK_response_annotations_question', 'question_id', 'questions', 'NO ACTION'],
      ['FK_response_annotations_parent', 'parent_id', 'response_annotations', 'CASCADE'],
      ['FK_response_annotations_author', 'author_id', 'administradores', 'SET NULL'],
      ['FK_response_annotations_resolved_by', 'resolved_by', 'administradores', 'SET NULL'],
    ];
    for (const [name, column, table, onDelete] of foreignKeys) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = '${name}'
          ) THEN
            ALTER TABLE "response_annotations"
            ADD CONSTRAINT "${name}"
            FOREIGN KEY ("${column}")
            REFERENCES "${table}"("id")
            ON DELETE ${onDelete} ON UPDATE NO ACTION;
          END IF;
        END
        $$;
      `);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "response_annotations"`);
  }
}
