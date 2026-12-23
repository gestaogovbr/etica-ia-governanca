import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Notificações do usuário (sino da barra superior): citação em anotação, resposta ou
 * resolução do thread por outra pessoa e projeto compartilhado. Convite para quem ainda
 * não tem conta fica em recipient_identifier (e-mail minúsculo ou CPF canônico) e aparece
 * no primeiro acesso. seen_at marca a notificação como vista.
 */
export class CreateNotifications1731544700000 implements MigrationInterface {
  name = 'CreateNotifications1731544700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "notifications" (
        "id" SERIAL NOT NULL,
        "recipient_user_id" integer,
        "recipient_identifier" character varying(150),
        "type" character varying(40) NOT NULL,
        "project_id" integer NOT NULL,
        "response_id" integer,
        "annotation_id" integer,
        "actor_id" integer,
        "seen_at" TIMESTAMP,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_notifications" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_notifications_recipient" CHECK ("recipient_user_id" IS NOT NULL OR "recipient_identifier" IS NOT NULL)
      )
    `);

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifications_recipient_user" ON "notifications" ("recipient_user_id", "seen_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_notifications_recipient_identifier" ON "notifications" ("recipient_identifier", "seen_at")`,
    );

    const foreignKeys: Array<[string, string, string, string]> = [
      ['FK_notifications_recipient_user', 'recipient_user_id', 'administradores', 'CASCADE'],
      ['FK_notifications_project', 'project_id', 'projects', 'CASCADE'],
      ['FK_notifications_response', 'response_id', 'responses', 'CASCADE'],
      ['FK_notifications_annotation', 'annotation_id', 'response_annotations', 'CASCADE'],
      ['FK_notifications_actor', 'actor_id', 'administradores', 'SET NULL'],
    ];
    for (const [name, column, table, onDelete] of foreignKeys) {
      await queryRunner.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = '${name}'
          ) THEN
            ALTER TABLE "notifications"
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
    await queryRunner.query(`DROP TABLE IF EXISTS "notifications"`);
  }
}
