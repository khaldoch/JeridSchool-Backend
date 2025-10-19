import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBaseEntityColumnsToSession1747741000000
  implements MigrationInterface
{
  name = 'AddBaseEntityColumnsToSession1747741000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if the createdAt column exists
    const createdAtExists = await this.checkIfColumnExists(
      queryRunner,
      'session',
      'createdat',
    );
    if (!createdAtExists) {
      // Add createdAt column
      await queryRunner.query(
        `ALTER TABLE "session" ADD "createdat" TIMESTAMP NOT NULL DEFAULT now()`,
      );
      console.log('Added createdAt column to session table');
    }

    // Check if the updatedAt column exists
    const updatedAtExists = await this.checkIfColumnExists(
      queryRunner,
      'session',
      'updatedat',
    );
    if (!updatedAtExists) {
      // Add updatedAt column
      await queryRunner.query(
        `ALTER TABLE "session" ADD "updatedat" TIMESTAMP NOT NULL DEFAULT now()`,
      );
      console.log('Added updatedAt column to session table');
    }

    // Check if the createdBy column exists
    const createdByExists = await this.checkIfColumnExists(
      queryRunner,
      'session',
      'createdby',
    );
    if (!createdByExists) {
      // Add createdBy column
      await queryRunner.query(
        `ALTER TABLE "session" ADD "createdby" character varying`,
      );
      console.log('Added createdBy column to session table');
    }

    // Check if the updatedBy column exists
    const updatedByExists = await this.checkIfColumnExists(
      queryRunner,
      'session',
      'updatedby',
    );
    if (!updatedByExists) {
      // Add updatedBy column
      await queryRunner.query(
        `ALTER TABLE "session" ADD "updatedby" character varying`,
      );
      console.log('Added updatedBy column to session table');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the columns in reverse order
    await queryRunner.query(`ALTER TABLE "session" DROP COLUMN "updatedby"`);
    await queryRunner.query(`ALTER TABLE "session" DROP COLUMN "createdby"`);
    await queryRunner.query(`ALTER TABLE "session" DROP COLUMN "updatedat"`);
    await queryRunner.query(`ALTER TABLE "session" DROP COLUMN "createdat"`);
  }

  // Helper method to check if a column exists in a table
  private async checkIfColumnExists(
    queryRunner: QueryRunner,
    tableName: string,
    columnName: string,
  ): Promise<boolean> {
    const result = await queryRunner.query(`
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = '${tableName}' 
            AND column_name = '${columnName}'
        `);
    return result && result.length > 0;
  }
}
