import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migration to update existing session records to use the new status values
 */
export class UpdateExistingSessionStatuses1716196900000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Set pending for future sessions (sessions with dates after the current date)
    await queryRunner.query(`
      UPDATE "session"
      SET "status" = 'pending'
      WHERE "date" > CURRENT_DATE
    `);

    // Set not_reported for past sessions that are still ongoing
    await queryRunner.query(`
      UPDATE "session"
      SET "status" = 'not_reported'
      WHERE "date" < CURRENT_DATE
      AND "status" = 'ongoing'
    `);

    // For sessions happening today, we need to check the time
    // First, get the current time in hours and minutes
    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    // Update sessions for today based on their time slots
    // This is a bit complex because we need to parse the time slot string
    // We'll use a PL/pgSQL function to handle this
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_today_sessions() RETURNS void AS $$
      DECLARE
        session_record RECORD;
        start_hour INTEGER;
        start_minute INTEGER;
        end_hour INTEGER;
        end_minute INTEGER;
        current_hour INTEGER := ${currentHour};
        current_minute INTEGER := ${currentMinute};
        time_parts TEXT[];
        start_time TEXT;
        end_time TEXT;
      BEGIN
        FOR session_record IN
          SELECT id, timeslot, status
          FROM "session"
          WHERE "date" = CURRENT_DATE
            AND "status" = 'ongoing'
        LOOP
          -- Parse the time slot (format: "HH:MM => HH:MM")
          time_parts := string_to_array(session_record.timeslot, ' => ');
          start_time := time_parts[1];
          end_time := time_parts[2];

          -- Extract hours and minutes
          start_hour := CAST(split_part(start_time, ':', 1) AS INTEGER);
          start_minute := CAST(split_part(start_time, ':', 2) AS INTEGER);
          end_hour := CAST(split_part(end_time, ':', 1) AS INTEGER);
          end_minute := CAST(split_part(end_time, ':', 2) AS INTEGER);

          -- If current time is before session start time, set status to pending
          IF (current_hour < start_hour OR (current_hour = start_hour AND current_minute < start_minute)) THEN
            UPDATE "session" SET "status" = 'pending' WHERE id = session_record.id;
          -- If current time is after session end time, set status to not_reported
          ELSIF (current_hour > end_hour OR (current_hour = end_hour AND current_minute > end_minute)) THEN
            UPDATE "session" SET "status" = 'not_reported' WHERE id = session_record.id;
          -- Otherwise, keep as ongoing
          END IF;
        END LOOP;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Execute the function
    await queryRunner.query(`SELECT update_today_sessions()`);

    // Drop the function as it's no longer needed
    await queryRunner.query(`DROP FUNCTION update_today_sessions()`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Revert pending statuses to ongoing
    await queryRunner.query(`
      UPDATE "session"
      SET "status" = 'ongoing'
      WHERE "status" = 'pending'
    `);

    // Revert not_reported to ongoing
    await queryRunner.query(`
      UPDATE "session"
      SET "status" = 'ongoing'
      WHERE "status" = 'not_reported'
    `);
  }
}
