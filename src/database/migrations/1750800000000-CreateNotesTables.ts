import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateNotesTables1750800000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create notes_collection table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "notes_collection" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "name" character varying NOT NULL,
        "visibility" character varying NOT NULL DEFAULT 'private',
        "ownerId" uuid NOT NULL,
        "noteCount" integer NOT NULL DEFAULT 0,
        "topic" character varying,
        "createdBy" character varying,
        "updatedBy" character varying,
        "etablissementId" character varying,
        CONSTRAINT "FK_notes_collection_user" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE
      );
    `);

    // Create note table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "note" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "title" character varying NOT NULL,
        "content" text NOT NULL,
        "order" integer NOT NULL DEFAULT 0,
        "collectionId" uuid NOT NULL,
        "createdBy" character varying,
        "updatedBy" character varying,
        CONSTRAINT "FK_note_notes_collection" FOREIGN KEY ("collectionId") REFERENCES "notes_collection"("id") ON DELETE CASCADE
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "note";`);
    await queryRunner.query(`DROP TABLE IF EXISTS "notes_collection";`);
  }
}
