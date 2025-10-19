import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveCardTemplateUniqueConstraint1750800001000
  implements MigrationInterface
{
  name = 'RemoveCardTemplateUniqueConstraint1750800001000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Remove the unique constraint on etablissementId
    await queryRunner.query(`
      ALTER TABLE "card_template" 
      DROP CONSTRAINT IF EXISTS "card_template_etablissementId_key";
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Re-add the unique constraint if needed
    await queryRunner.query(`
      ALTER TABLE "card_template" 
      ADD CONSTRAINT "card_template_etablissementId_key" 
      UNIQUE ("etablissementId");
    `);
  }
}
