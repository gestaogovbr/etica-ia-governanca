import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDemoModeAssessments1731544800000
  implements MigrationInterface
{
  name = 'CreateDemoModeAssessments1731544800000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "demo_mode_assessments" (
        "id" SERIAL NOT NULL,
        "visit_id" uuid NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'IN_PROGRESS',
        "track_code" character varying(120),
        "classification_profile_id" integer,
        "classification_levels_version" integer,
        "triage_level" character varying(60),
        "completed_session_codes" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "current_session_code" character varying(120),
        "total_score" numeric(10,2) NOT NULL DEFAULT 0,
        "final_level" character varying(120),
        "finished_at" TIMESTAMP,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_demo_mode_assessments" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_demo_mode_assessments_visit" UNIQUE ("visit_id")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_demo_mode_assessments_date_created"
        ON "demo_mode_assessments" ("date_created")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_demo_mode_assessments_status"
        ON "demo_mode_assessments" ("status")
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "demo_mode_answers" (
        "id" SERIAL NOT NULL,
        "assessment_id" integer NOT NULL,
        "question_id" integer NOT NULL,
        "question_version" integer,
        "value_parsed" jsonb,
        "points" numeric(10,2) NOT NULL DEFAULT 0,
        CONSTRAINT "PK_demo_mode_answers" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_demo_mode_answers_question" UNIQUE ("assessment_id", "question_id"),
        CONSTRAINT "FK_demo_mode_answers_assessment" FOREIGN KEY ("assessment_id")
          REFERENCES "demo_mode_assessments"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_demo_mode_answers_question" FOREIGN KEY ("question_id")
          REFERENCES "questions"("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "demo_mode_answers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "demo_mode_assessments"`);
  }
}
