import { Command } from 'nestjs-command';
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InitialDatabaseSeed } from './initial.seed';

@Injectable()
export class SeedCommand {
  constructor(private dataSource: DataSource) {}

  @Command({
    command: 'seed:database',
    describe: 'Seed the database with initial data',
  })
  async seed() {
    const seeder = new InitialDatabaseSeed(this.dataSource);
    await seeder.run();
  }
}
