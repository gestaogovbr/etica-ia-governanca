import { MigrationInterface, QueryRunner } from 'typeorm';

export class SanitizeDefaultAdministratorSocialNumber1731543500000
  implements MigrationInterface
{
  name = 'SanitizeDefaultAdministratorSocialNumber1731543500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const adminId = Number(process.env.DEFAULT_ADMIN_ID ?? 1);
    const socialNumber =
      process.env.DEFAULT_ADMIN_SOCIAL_NUMBER ?? 'SEED-ADMIN-1';

    await queryRunner.query(
      `
        UPDATE "administradores" admin
        SET
          "social_number" = $2,
          "date_updated" = now()
        WHERE admin."id" = $1
          AND admin."social_number" IS DISTINCT FROM $2
          AND NOT EXISTS (
            SELECT 1
            FROM "administradores" other_admin
            WHERE other_admin."social_number" = $2
              AND other_admin."id" <> admin."id"
          )
      `,
      [adminId, socialNumber],
    );
  }

  public async down(): Promise<void> {
    // Intentionally left empty: do not restore personal data into the database.
  }
}
