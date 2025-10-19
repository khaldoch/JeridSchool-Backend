import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAttendanceColumnsToSession1716307200000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    try {
      // Check if the session table exists
      const tableExists = await queryRunner.hasTable('session');
      if (!tableExists) {
        console.log('Session table does not exist yet, skipping migration');
        return;
      }

      // Get the session table
      const sessionTable = await queryRunner.getTable('session');

      // Add studentcount column if it doesn't exist
      if (!sessionTable.findColumnByName('studentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "studentcount" integer NOT NULL DEFAULT 0`,
        );
        console.log('Added studentcount column to session table');
      }

      // Add presentcount column if it doesn't exist
      if (!sessionTable.findColumnByName('presentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "presentcount" integer NOT NULL DEFAULT 0`,
        );
        console.log('Added presentcount column to session table');
      }

      // Add absentcount column if it doesn't exist
      if (!sessionTable.findColumnByName('absentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "absentcount" integer NOT NULL DEFAULT 0`,
        );
        console.log('Added absentcount column to session table');
      }

      // Add latecount column if it doesn't exist
      if (!sessionTable.findColumnByName('latecount')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "latecount" integer NOT NULL DEFAULT 0`,
        );
        console.log('Added latecount column to session table');
      }

      // Add leftearlycount column if it doesn't exist
      if (!sessionTable.findColumnByName('leftearlycount')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "leftearlycount" integer NOT NULL DEFAULT 0`,
        );
        console.log('Added leftearlycount column to session table');
      }

      // Add attendancetaken column if it doesn't exist
      if (!sessionTable.findColumnByName('attendancetaken')) {
        await queryRunner.query(
          `ALTER TABLE "session" ADD COLUMN "attendancetaken" boolean NOT NULL DEFAULT false`,
        );
        console.log('Added attendancetaken column to session table');
      }
    } catch (error) {
      console.error('Error in migration:', error);
      throw error;
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    try {
      // Check if the session table exists
      const tableExists = await queryRunner.hasTable('session');
      if (!tableExists) {
        console.log('Session table does not exist, skipping rollback');
        return;
      }

      // Get the session table
      const sessionTable = await queryRunner.getTable('session');

      // Drop columns in reverse order if they exist
      if (sessionTable.findColumnByName('attendancetaken')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "attendancetaken"`,
        );
        console.log('Dropped attendancetaken column from session table');
      }

      if (sessionTable.findColumnByName('leftearlycount')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "leftearlycount"`,
        );
        console.log('Dropped leftearlycount column from session table');
      }

      if (sessionTable.findColumnByName('latecount')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "latecount"`,
        );
        console.log('Dropped latecount column from session table');
      }

      if (sessionTable.findColumnByName('absentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "absentcount"`,
        );
        console.log('Dropped absentcount column from session table');
      }

      if (sessionTable.findColumnByName('presentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "presentcount"`,
        );
        console.log('Dropped presentcount column from session table');
      }

      if (sessionTable.findColumnByName('studentcount')) {
        await queryRunner.query(
          `ALTER TABLE "session" DROP COLUMN "studentcount"`,
        );
        console.log('Dropped studentcount column from session table');
      }
    } catch (error) {
      console.error('Error in migration rollback:', error);
      throw error;
    }
  }
}
