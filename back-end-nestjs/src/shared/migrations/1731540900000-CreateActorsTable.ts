import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateActorsTable1731540900000 implements MigrationInterface {
  name = 'CreateActorsTable1731540900000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "actors" (
        "id" SERIAL NOT NULL,
        "name" character varying(150) NOT NULL,
        "active" boolean NOT NULL DEFAULT true,
        "date_created" TIMESTAMP NOT NULL DEFAULT now(),
        "date_updated" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_d8608598c2c4f907a78de2ae461" PRIMARY KEY ("id")
      )
    `);

    const actors = [
      'Gestor de Negócio/Cliente',
      'Analista de Negócio',
      'Desenvolvedor/Cientista de Dados',
      'Especialista em Privacidade (PPD)',
      'Especialista em Ética/Risco de IA',
      'Especialista Jurídico',
      'Especialista em Segurança',
      'Especialista em Testes/QA',
      'Especialista em UX',
      'Responsável pela Sustentação',
      'Gestor do Órgão',
      'Especialista em Gestão de Dados',
    ];

    for (const name of actors) {
      await queryRunner.query(
        `INSERT INTO "actors" ("name", "active")
         SELECT $1::character varying(150), true
         WHERE NOT EXISTS (
           SELECT 1 FROM "actors" WHERE "name" = $1::character varying(150)
         )`,
        [name],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "actors"');
  }
}
