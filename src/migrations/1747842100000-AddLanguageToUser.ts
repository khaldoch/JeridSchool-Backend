import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLanguageToUser1747842100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    try {
      const tableExists = await queryRunner.hasTable('user');
      if (!tableExists) {
        console.log('User table does not exist yet, skipping migration');
        return;
      }

      const userTable = await queryRunner.getTable('user');

      if (!userTable?.findColumnByName('language')) {
        await queryRunner.query(
          `ALTER TABLE "user" ADD COLUMN "language" character varying(2) NOT NULL DEFAULT 'XX'`,
        );
        console.log('Added language column to user table');
      }
    } catch (error) {
      console.error('Error adding language column to user table:', error);
      throw error;
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    try {
      const tableExists = await queryRunner.hasTable('user');
      if (!tableExists) {
        console.log('User table does not exist, skipping rollback');
        return;
      }

      const userTable = await queryRunner.getTable('user');
      if (userTable?.findColumnByName('language')) {
        await queryRunner.query(
          `ALTER TABLE "user" DROP COLUMN "language"`,
        );
        console.log('Dropped language column from user table');
      }
    } catch (error) {
      console.error('Error dropping language column from user table:', error);
      throw error;
    }
  }
}

