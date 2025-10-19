import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  NotesCollection,
  CollectionVisibility,
} from './entities/notes-collection.entity';
import { Note } from './entities/note.entity';
import { CreateNotesCollectionDto } from './dto/create-notes-collection.dto';
import { UpdateNotesCollectionDto } from './dto/update-notes-collection.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { Role } from '../../auth/enums/role.enum';

@Injectable()
export class NotesService {
  private readonly logger = new Logger(NotesService.name);

  constructor(
    @InjectRepository(NotesCollection)
    private collectionRepository: Repository<NotesCollection>,
    @InjectRepository(Note)
    private noteRepository: Repository<Note>,
  ) {}

  // Collection methods
  async createCollection(
    userId: string,
    userRole: Role,
    createCollectionDto: CreateNotesCollectionDto,
    etablissementId?: string,
  ): Promise<NotesCollection> {
    // Check if user has reached the collection limit (10 collections)
    const userCollections = await this.collectionRepository.count({
      where: { ownerId: userId },
    });

    if (userCollections >= 10) {
      throw new BadRequestException(
        'You cannot create more than 10 collections',
      );
    }

    // Log the user information for debugging
    this.logger.debug(
      `Creating collection for user: ${userId}, role: ${userRole}`,
    );

    const collection = this.collectionRepository.create({
      ...createCollectionDto,
      ownerId: userId,
      noteCount: 0,
      createdBy: userId,
      updatedBy: userId,
      // Use the etablissementId if provided
      etablissementId: etablissementId || null,
    });

    this.logger.debug(
      `Collection to be created: ${JSON.stringify(collection)}`,
    );
    return this.collectionRepository.save(collection);
  }

  async findAllCollections(
    userId: string,
    userRole: Role,
    etablissementId?: string,
  ): Promise<NotesCollection[]> {
    // Get collections with their notes loaded
    const collections = await this.collectionRepository.find({
      where: [{ ownerId: userId }],
      relations: ['notes'],
    });

    // Update the noteCount for each collection based on actual notes length
    for (const collection of collections) {
      collection.noteCount = collection.notes?.length || 0;
      await this.collectionRepository.save(collection);
    }

    return collections;
  }

  // Add this helper method at the top of your service
  private canAccessPrivateContent(
    userRole: Role,
    ownerId: string,
    userId: string,
    userEtablissementId?: string,
    contentEtablissementId?: string,
  ): boolean {
    // Regular users can only access their own private content
    return ownerId === userId;
  }

  // Then modify findCollectionById:
  async findCollectionById(
    id: string,
    userId: string,
    userRole: Role,
    userEtablissementId?: string,
  ) {
    const collection = await this.collectionRepository.findOne({
      where: { id },
      relations: ['notes'],
    });

    if (!collection) throw new NotFoundException('Collection not found');

    if (collection.visibility === CollectionVisibility.PRIVATE) {
      if (
        !this.canAccessPrivateContent(
          userRole,
          collection.ownerId,
          userId,
          userEtablissementId,
          collection.etablissementId,
        )
      ) {
        throw new ForbiddenException('No permission for private content');
      }
    }

    return collection;
  }

  async updateCollection(
    id: string,
    userId: string,
    userRole: Role,
    updateCollectionDto: UpdateNotesCollectionDto,
  ): Promise<NotesCollection> {
    const collection = await this.findCollectionById(id, userId, userRole);

    // Check if user has permission to update this collection
    if (collection.ownerId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this collection',
      );
    }

    // Update the collection
    Object.assign(collection, updateCollectionDto);
    return this.collectionRepository.save(collection);
  }

  async removeCollection(
    id: string,
    userId: string,
    userRole: Role,
  ): Promise<void> {
    const collection = await this.findCollectionById(id, userId, userRole);

    // Check if user has permission to delete this collection
    if (collection.ownerId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to delete this collection',
      );
    }

    await this.collectionRepository.remove(collection);
  }

  // Note methods
  async createNote(
    userId: string,
    userRole: Role,
    createNoteDto: CreateNoteDto,
  ): Promise<Note> {
    try {
      this.logger.debug(
        `Creating note with data: ${JSON.stringify(createNoteDto)}`,
      );

      const collection = await this.findCollectionById(
        createNoteDto.collectionId,
        userId,
        userRole,
      );

      // Check if user has permission to add notes to this collection
      if (collection.ownerId !== userId) {
        throw new ForbiddenException(
          'You do not have permission to add notes to this collection',
        );
      }

      // Check if collection has reached the note limit (100 notes)
      if (collection.noteCount >= 100) {
        throw new BadRequestException(
          'A collection cannot contain more than 100 notes',
        );
      }

      // Get the actual count of notes in the collection
      const actualNoteCount = await this.noteRepository.count({
        where: { collectionId: collection.id },
      });

      // Set the order to be the last position if not specified
      if (createNoteDto.order === undefined) {
        createNoteDto.order = actualNoteCount;
      }

      const note = this.noteRepository.create({
        ...createNoteDto,
        createdBy: userId,
        updatedBy: userId,
      });

      this.logger.debug(`Saving note: ${JSON.stringify(note)}`);
      const savedNote = await this.noteRepository.save(note);
      this.logger.debug(`Note saved successfully with ID: ${savedNote.id}`);

      try {
        // Update the note count in the collection with the actual count + 1
        collection.noteCount = actualNoteCount + 1;
        await this.collectionRepository.save(collection);
        this.logger.debug(
          `Updated collection note count to ${collection.noteCount}`,
        );
      } catch (collectionError) {
        this.logger.error(
          `Error updating collection note count: ${collectionError.message}`,
        );
        // Continue even if collection update fails - we don't want to lose the note
      }

      // Return a clean note object without circular references
      const cleanNote = { ...savedNote };
      if (cleanNote.collection) {
        delete cleanNote.collection.notes;
      }

      return cleanNote;
    } catch (error) {
      this.logger.error(`Error creating note: ${error.message}`);
      this.logger.error(`Error stack: ${error.stack}`);
      throw new InternalServerErrorException(
        `Failed to create note: ${error.message}`,
      );
    }
  }

  async findNoteById(
    id: string,
    userId: string,
    userRole: Role,
    etablissementId?: string,
  ) {
    const note = await this.noteRepository.findOne({
      where: { id },
      relations: ['collection'],
    });

    // Apply same rules as collection access
    if (note.collection.visibility === CollectionVisibility.PRIVATE) {
      const isAdminFromSameSchool =
        userRole === Role.ADMIN &&
        note.collection.etablissementId === etablissementId;

      if (note.collection.ownerId !== userId && !isAdminFromSameSchool) {
        throw new ForbiddenException('No permission for private note');
      }
    }

    return note;
  }

  async updateNote(
    id: string,
    userId: string,
    userRole: Role,
    updateNoteDto: UpdateNoteDto,
  ): Promise<Note> {
    const note = await this.findNoteById(id, userId, userRole);
    const collection = note.collection;

    // Check if user has permission to update this note
    if (collection.ownerId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to update this note',
      );
    }

    // Update the note
    Object.assign(note, updateNoteDto, { updatedBy: userId });
    return this.noteRepository.save(note);
  }

  async removeNote(id: string, userId: string, userRole: Role): Promise<void> {
    try {
      const note = await this.findNoteById(id, userId, userRole);
      if (!note) {
        throw new NotFoundException(`Note with ID ${id} not found`);
      }

      const collection = note.collection;
      const deletedNoteOrder = note.order;

      // Check if user has permission to delete this note
      if (collection.ownerId !== userId) {
        throw new ForbiddenException(
          'You do not have permission to delete this note',
        );
      }

      // Delete the note by ID for reliability
      await this.noteRepository.delete(id);

      // Remove the note from the in-memory notes array if present
      if (collection.notes) {
        collection.notes = collection.notes.filter((n) => n.id !== id);
      }

      // Update the order of all notes that come after the deleted note
      await this.noteRepository
        .createQueryBuilder()
        .update(Note)
        .set({
          order: () => 'order - 1',
          updatedBy: userId,
        })
        .where('collectionId = :collectionId AND order > :deletedOrder', {
          collectionId: collection.id,
          deletedOrder: deletedNoteOrder,
        })
        .execute();

      // Get the actual count of notes in the collection after deletion
      const actualNoteCount = await this.noteRepository.count({
        where: { collectionId: collection.id },
      });

      // Update the collection's note count
      collection.noteCount = actualNoteCount;
      await this.collectionRepository.save(collection);

      this.logger.debug(
        `Successfully deleted note ${id} and updated collection count to ${actualNoteCount}`,
      );
    } catch (error) {
      this.logger.error(`Error removing note: ${error.message}`);
      this.logger.error(`Error stack: ${error.stack}`);
      throw new InternalServerErrorException(
        `Failed to delete note: ${error.message}`,
      );
    }
  }
}
