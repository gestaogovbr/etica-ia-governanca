import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCoreApplicationTables1697220002000
  implements MigrationInterface
{
  name = 'CreateCoreApplicationTables1697220002000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.info(
      JSON.stringify({
        _msg: 'Creating core application tables',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
      }),
    );

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "administradores" (
        "id" SERIAL PRIMARY KEY,
        "name" character varying(150) NOT NULL,
        "social_number" character varying(14) NOT NULL UNIQUE,
        "email" character varying(150) NOT NULL UNIQUE,
        "position" character varying(150),
        "last_access" TIMESTAMP,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "active" boolean NOT NULL DEFAULT true,
        "password" character varying(255)
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "sessions" (
        "id" SERIAL PRIMARY KEY,
        "code" character varying(120) NOT NULL,
        "name" character varying(200) NOT NULL,
        "description" text NOT NULL,
        "priority" integer NOT NULL DEFAULT 0,
        "ethical_principles" text NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "projects" (
        "id" SERIAL NOT NULL,
        "name" character varying(150) NOT NULL,
        "responsible" character varying(150) NOT NULL,
        "description" text,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_6271df0a7aed1d6c0691ce6ac50" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "questions" (
        "id" SERIAL PRIMARY KEY,
        "code" character varying(120) NOT NULL,
        "session_id" integer,
        "text" text NOT NULL,
        "type" character varying(30) NOT NULL,
        "weights" numeric(10,2) NOT NULL DEFAULT 1,
        "options" jsonb,
        "is_critical" boolean NOT NULL DEFAULT false,
        "active" boolean NOT NULL DEFAULT true,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "actors" jsonb,
        "conditional_field" character varying(120),
        "conditional_value" character varying(250),
        CONSTRAINT "FK_6a122873055961342d11ea9e3eb" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "responses" (
        "id" SERIAL NOT NULL,
        "status" character varying(60) NOT NULL DEFAULT 'SUBMITTED',
        "total_score" numeric(10,2) NOT NULL DEFAULT '0',
        "meta" jsonb,
        "session_scores" jsonb DEFAULT '[]'::jsonb,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "project_id" integer,
        CONSTRAINT "PK_be3bdac59bd243dff421ad7bf70" PRIMARY KEY ("id"),
        CONSTRAINT "FK_d582347b6624cee2ce9cacd170d" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "response_answers" (
        "id" SERIAL NOT NULL,
        "value" text,
        "value_parsed" jsonb,
        "points" numeric(10,2) NOT NULL DEFAULT '0',
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        "response_id" integer,
        "question_id" integer,
        CONSTRAINT "PK_4a207e2b41f9bcf8ead459d4b20" PRIMARY KEY ("id"),
        CONSTRAINT "FK_9556dcba71bb5a3bccd76570230" FOREIGN KEY ("response_id") REFERENCES "responses"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_d3198eac72f77a48ecf92af6a22" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "logs" (
        "id" SERIAL NOT NULL,
        "user_id" integer,
        "user_email" character varying(180),
        "ip" character varying(64),
        "action" character varying(30) NOT NULL,
        "module" character varying(80) NOT NULL,
        "record_id" character varying(64),
        "route" character varying(255),
        "method" character varying(10),
        "status" character varying(16) NOT NULL,
        "detail" jsonb,
        "user_agent" text,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_fb1b805f2f7795de79fa69340ba" PRIMARY KEY ("id")
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_284f9d463eabac923884ec4a86" ON "sessions" ("code")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_9eb6109f2b2a7b5514e3392b0f" ON "questions" ("code")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_807abb1f01d751e24c2a5fda8e" ON "logs" ("action")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_8ff41d6b2292dd2ae524121421" ON "logs" ("module")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_8ff41d6b2292dd2ae524121421"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_807abb1f01d751e24c2a5fda8e"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_9eb6109f2b2a7b5514e3392b0f"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_284f9d463eabac923884ec4a86"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS "response_answers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "responses"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "questions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "projects"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "sessions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "administradores"`);
  }
}
