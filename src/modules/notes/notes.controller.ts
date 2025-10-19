import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { NotesService } from './notes.service';
import { CreateNotesCollectionDto } from './dto/create-notes-collection.dto';
import { UpdateNotesCollectionDto } from './dto/update-notes-collection.dto';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NotesCollection } from './entities/notes-collection.entity';
import { Note } from './entities/note.entity';

import { Roles } from '../../auth/decorators/roles.decorator';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { AuthGuard } from '@nestjs/passport';
import { Role } from '../../auth/enums/role.enum';
import { RequestWithUser } from '../../auth/middleware/user-info.middleware';

@UseGuards(AuthGuard('jwt'), RolesGuard)
@ApiTags('Notes')
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  // Collection endpoints
  @Post('collections')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Create a new notes collection' })
  @ApiBody({ type: CreateNotesCollectionDto })
  @ApiResponse({
    status: 201,
    description: 'Collection successfully created',
    type: NotesCollection,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createCollection(
    @Body() createCollectionDto: CreateNotesCollectionDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Pass the etablissementId from the JWT token if available
    return this.notesService.createCollection(
      req.user.id,
      req.user.role,
      createCollectionDto,
      req.user.etablissementId,
    );
  }

  @Get('collections')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get all notes collections for the current user' })
  @ApiResponse({
    status: 200,
    description: 'Return all collections for the current user',
    type: [NotesCollection],
  })
  async findAllCollections(@Request() req: RequestWithUser) {
    console.log('JWT Payload:', {
      id: req.user?.id,
      role: req.user?.role,
      etablissementId: req.user?.etablissementId, // CRITICAL FIELD
    });

    return this.notesService.findAllCollections(
      req.user.id,
      req.user.role,
      req.user.etablissementId, // Pass this to service
    );
  }

  @Get('collections/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get a notes collection by ID' })
  @ApiParam({
    name: 'id',
    description: 'Collection ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the collection',
    type: NotesCollection,
  })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async findCollectionById(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.findCollectionById(
      id,
      req.user.id,
      req.user.role,
      req.user.etablissementId,
    );
  }

  @Patch('collections/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Update a notes collection' })
  @ApiParam({
    name: 'id',
    description: 'Collection ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateNotesCollectionDto })
  @ApiResponse({
    status: 200,
    description: 'Collection successfully updated',
    type: NotesCollection,
  })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async updateCollection(
    @Param('id') id: string,
    @Body() updateCollectionDto: UpdateNotesCollectionDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.updateCollection(
      id,
      req.user.id,
      req.user.role,
      updateCollectionDto,
    );
  }

  @Delete('collections/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Delete a notes collection' })
  @ApiParam({
    name: 'id',
    description: 'Collection ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Collection successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Collection not found' })
  async removeCollection(
    @Param('id') id: string,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.removeCollection(id, req.user.id, req.user.role);
  }

  // Note endpoints
  @Post('notes')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Create a new note' })
  @ApiBody({ type: CreateNoteDto })
  @ApiResponse({
    status: 201,
    description: 'Note successfully created',
    type: Note,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createNote(
    @Body() createNoteDto: CreateNoteDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    try {
      const note = await this.notesService.createNote(
        req.user.id,
        req.user.role,
        createNoteDto,
      );

      // Ensure we're not returning circular references
      if (note.collection && note.collection.notes) {
        delete note.collection.notes;
      }

      return note;
    } catch (error) {
      console.error(`Error in createNote controller: ${error.message}`);
      throw error;
    }
  }

  @Get('notes/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Get a note by ID' })
  @ApiParam({
    name: 'id',
    description: 'Note ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the note',
    type: Note,
  })
  @ApiResponse({ status: 404, description: 'Note not found' })
  async findNoteById(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.findNoteById(
      id,
      req.user.id,
      req.user.role,
      req.user.etablissementId,
    );
  }

  @Patch('notes/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Update a note' })
  @ApiParam({
    name: 'id',
    description: 'Note ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateNoteDto })
  @ApiResponse({
    status: 200,
    description: 'Note successfully updated',
    type: Note,
  })
  @ApiResponse({ status: 404, description: 'Note not found' })
  async updateNote(
    @Param('id') id: string,
    @Body() updateNoteDto: UpdateNoteDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.updateNote(
      id,
      req.user.id,
      req.user.role,
      updateNoteDto,
    );
  }

  @Delete('notes/:id')
  @Roles(
    Role.TEACHER,
    Role.STUDENT,
    Role.PARENT,
    Role.ADMIN,
    Role.SUPER_ADMIN,
    Role.B2C_CLIENT,
  )
  @ApiOperation({ summary: 'Delete a note' })
  @ApiParam({
    name: 'id',
    description: 'Note ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Note successfully deleted',
  })
  @ApiResponse({ status: 404, description: 'Note not found' })
  async removeNote(@Param('id') id: string, @Request() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.notesService.removeNote(id, req.user.id, req.user.role);
  }
}
