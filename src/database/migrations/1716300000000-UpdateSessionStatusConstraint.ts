import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration to update the session status column to be non-nullable with a default value
 */
export class UpdateSessionStatusConstraint1716300000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, update any null values to 'pending'
    await queryRunner.query(`
      UPDATE "session"
      SET "status" = 'pending'
      WHERE "status" IS NULL
    `);

    // Then alter the column to be non-nullable with a default value
    await queryRunner.query(`
      ALTER TABLE "session"
      ALTER COLUMN "status" SET NOT NULL,
      ALTER COLUMN "status" SET DEFAULT 'pending'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert the column to be nullable and remove the default value
    await queryRunner.query(`
      ALTER TABLE "session"
      ALTER COLUMN "status" DROP NOT NULL,
      ALTER COLUMN "status" DROP DEFAULT
    `);
  }
}
