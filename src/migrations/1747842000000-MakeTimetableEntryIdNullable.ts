import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeTimetableEntryIdNullable1747842000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, let's check if the column exists and what its name is
    const tableColumns = await queryRunner.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'attendance' AND table_schema = 'public'
    `);

    // Log the column names for debugging
    console.log(
      'Attendance table columns:',
      tableColumns.map((col) => col.column_name),
    );

    // Find the timetable entry ID column (it might be named differently)
    const timetableEntryIdColumn = tableColumns.find(
      (col) =>
        col.column_name.toLowerCase().includes('timetable') &&
        col.column_name.toLowerCase().includes('entry') &&
        col.column_name.toLowerCase().includes('id'),
    );

    if (timetableEntryIdColumn) {
      const columnName = timetableEntryIdColumn.column_name;
      console.log(`Found timetable entry ID column: ${columnName}`);

      // Make the column nullable
      await queryRunner.query(`
        ALTER TABLE "attendance"
        ALTER COLUMN "${columnName}" DROP NOT NULL
      `);
    } else {
      console.log('Timetable entry ID column not found in attendance table');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // First, let's check if the column exists and what its name is
    const tableColumns = await queryRunner.query(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_name = 'attendance' AND table_schema = 'public'
    `);

    // Find the timetable entry ID column
    const timetableEntryIdColumn = tableColumns.find(
      (col) =>
        col.column_name.toLowerCase().includes('timetable') &&
        col.column_name.toLowerCase().includes('entry') &&
        col.column_name.toLowerCase().includes('id'),
    );

    if (timetableEntryIdColumn) {
      const columnName = timetableEntryIdColumn.column_name;

      // Make the column not nullable
      await queryRunner.query(`
        ALTER TABLE "attendance"
        ALTER COLUMN "${columnName}" SET NOT NULL
      `);
    }
  }
}
export class CreateCardTemplateTable1752000000000
  implements MigrationInterface
{
  name = 'CreateCardTemplateTable1752000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
          CREATE TABLE "card_template" (
              "id" uuid NOT NULL DEFAULT gen_random_uuid(),
              "name" character varying(100) NOT NULL,
              "previewImageUrl" character varying(255),
              "config" jsonb NOT NULL,
              "description" text,
              "etablissementId" uuid,
              CONSTRAINT "PK_card_template_id" PRIMARY KEY ("id"),
              CONSTRAINT "FK_card_template_etablissement" FOREIGN KEY ("etablissementId") REFERENCES "etablissement"("id") ON DELETE CASCADE
          )
      `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "card_template"`);
  }
}
