import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddFileFieldsToMessage1703000000000 implements MigrationInterface {
  name = 'AddFileFieldsToMessage1703000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if columns exist before adding them
    const table = await queryRunner.getTable('message');
    
    const columnsToAdd = [
      { name: 'fileName', type: 'varchar', isNullable: true },
      { name: 'filePath', type: 'varchar', isNullable: true },
      { name: 'fileSize', type: 'integer', isNullable: true },
      { name: 'mimeType', type: 'varchar', isNullable: true },
      { name: 'messageType', type: 'varchar', default: "'text'", isNullable: false },
    ];

    for (const columnDef of columnsToAdd) {
      const columnExists = table.columns.find(column => column.name === columnDef.name);
      
      if (!columnExists) {
        await queryRunner.addColumn('message', new TableColumn(columnDef));
        console.log(`Added column ${columnDef.name} to message table`);
      } else {
        console.log(`Column ${columnDef.name} already exists in message table`);
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove file-related columns from message table
    await queryRunner.dropColumns('message', [
      'fileName',
      'filePath', 
      'fileSize',
      'mimeType',
      'messageType',
    ]);
  }
}