import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotesService } from './notes.service';
import { NotesController } from './notes.controller';
import { NotesCollection } from './entities/notes-collection.entity';
import { Note } from './entities/note.entity';

@Module({
  imports: [TypeOrmModule.forFeature([NotesCollection, Note])],
  controllers: [NotesController],
  providers: [NotesService],
  exports: [NotesService],
})
export class NotesModule {}
