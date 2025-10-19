import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration to update the session status enum and make the status column nullable
 */
export class UpdateSessionStatusEnum1716196800000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, create a new type with the updated enum values
    await queryRunner.query(`
      CREATE TYPE "session_status_enum_new" AS ENUM('ongoing', 'reported', 'not_reported', 'canceled')
    `);

    // Add a temporary column with the new type
    await queryRunner.query(`
      ALTER TABLE "session" ADD COLUMN "status_new" "session_status_enum_new"
    `);

    // Copy data from the old column to the new one
    await queryRunner.query(`
      UPDATE "session" 
      SET "status_new" = "status"::text::"session_status_enum_new"
    `);

    // Drop the old column
    await queryRunner.query(`
      ALTER TABLE "session" DROP COLUMN "status"
    `);

    // Rename the new column to the original name
    await queryRunner.query(`
      ALTER TABLE "session" RENAME COLUMN "status_new" TO "status"
    `);

    // Make the status column nullable
    await queryRunner.query(`
      ALTER TABLE "session" ALTER COLUMN "status" DROP NOT NULL
    `);

    // Drop the old type
    await queryRunner.query(`
      DROP TYPE "session_status_enum"
    `);

    // Rename the new type to the original name
    await queryRunner.query(`
      ALTER TYPE "session_status_enum_new" RENAME TO "session_status_enum"
    `);

    // Add indexes for improved query performance
    await queryRunner.query(`
      CREATE INDEX "idx_session_date_status" ON "session" ("date", "status")
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_session_timeslot" ON "session" ("timeslot")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the indexes
    await queryRunner.query(`
      DROP INDEX "idx_session_timeslot"
    `);

    await queryRunner.query(`
      DROP INDEX "idx_session_date_status"
    `);

    // Create a new type without the 'not_reported' value
    await queryRunner.query(`
      CREATE TYPE "session_status_enum_old" AS ENUM('ongoing', 'reported', 'canceled')
    `);

    // Add a temporary column with the old type
    await queryRunner.query(`
      ALTER TABLE "session" ADD COLUMN "status_old" "session_status_enum_old"
    `);

    // Copy data from the current column to the temporary one
    // Convert 'not_reported' to 'ongoing' for backward compatibility
    await queryRunner.query(`
      UPDATE "session" 
      SET "status_old" = 
        CASE 
          WHEN "status" = 'not_reported' THEN 'ongoing'::text::"session_status_enum_old"
          ELSE "status"::text::"session_status_enum_old"
        END
    `);

    // Drop the current column
    await queryRunner.query(`
      ALTER TABLE "session" DROP COLUMN "status"
    `);

    // Rename the temporary column to the original name
    await queryRunner.query(`
      ALTER TABLE "session" RENAME COLUMN "status_old" TO "status"
    `);

    // Make the status column not nullable and set default
    await queryRunner.query(`
      ALTER TABLE "session" ALTER COLUMN "status" SET NOT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE "session" ALTER COLUMN "status" SET DEFAULT 'ongoing'
    `);

    // Drop the current type
    await queryRunner.query(`
      DROP TYPE "session_status_enum"
    `);

    // Rename the old type to the original name
    await queryRunner.query(`
      ALTER TYPE "session_status_enum_old" RENAME TO "session_status_enum"
    `);
  }
}
