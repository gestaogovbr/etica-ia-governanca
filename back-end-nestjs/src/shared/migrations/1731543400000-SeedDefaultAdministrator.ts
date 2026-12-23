import { MigrationInterface, QueryRunner } from 'typeorm';

export class SeedDefaultAdministrator1731543400000
  implements MigrationInterface
{
  name = 'SeedDefaultAdministrator1731543400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const defaultAdmin = {
      id: Number(process.env.DEFAULT_ADMIN_ID ?? 1),
      name: process.env.DEFAULT_ADMIN_NAME ?? 'Administrador do Sistema',
      socialNumber:
        process.env.DEFAULT_ADMIN_SOCIAL_NUMBER ?? 'SEED-ADMIN-1',
      email: process.env.DEFAULT_ADMIN_EMAIL ?? 'admin@example.invalid',
      position: process.env.DEFAULT_ADMIN_POSITION ?? 'Administrador',
      passwordHash: process.env.DEFAULT_ADMIN_PASSWORD_HASH ?? null,
      active:
        process.env.DEFAULT_ADMIN_ACTIVE?.toLowerCase() === 'true' ||
        Boolean(process.env.DEFAULT_ADMIN_PASSWORD_HASH),
    };

    console.info(
      JSON.stringify({
        _msg: 'Seeding default administrator',
        level: 'info',
        component: 'typeorm-migration',
        migration: this.name,
      }),
    );

    await queryRunner.query(
      `
      INSERT INTO "administradores"
        ("id", "name", "social_number", "email", "position", "last_access", "date_created", "date_updated", "active", "password")
      VALUES
        (
          $1,
          $2,
          $3,
          $4,
          $5,
          NULL,
          now(),
          now(),
          $6,
          $7
        )
      ON CONFLICT ("id") DO UPDATE SET
        "name" = EXCLUDED."name",
        "social_number" = EXCLUDED."social_number",
        "email" = EXCLUDED."email",
        "position" = EXCLUDED."position",
        "last_access" = EXCLUDED."last_access",
        "date_created" = EXCLUDED."date_created",
        "date_updated" = EXCLUDED."date_updated",
        "active" = EXCLUDED."active",
        "password" = EXCLUDED."password"
    `,
      [
        defaultAdmin.id,
        defaultAdmin.name,
        defaultAdmin.socialNumber,
        defaultAdmin.email,
        defaultAdmin.position,
        defaultAdmin.active,
        defaultAdmin.passwordHash,
      ],
    );

    await queryRunner.query(`
      SELECT setval(
        pg_get_serial_sequence('administradores', 'id'),
        GREATEST((SELECT COALESCE(MAX(id), 1) FROM "administradores"), 1),
        true
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
      DELETE FROM "administradores"
      WHERE "id" = 1
        AND "email" = $1
    `,
      [process.env.DEFAULT_ADMIN_EMAIL ?? 'admin@example.invalid'],
    );
  }
}
