import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  Request,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RequestWithUser } from 'src/auth/middleware/user-info.middleware';
import { SubjectService } from './subject.service';
import { CreateSubjectDto } from './dto/create-subject.dto';
import { UpdateSubjectDto } from './dto/update-subject.dto';
import { Subject } from './entities/subject.entity';

@ApiTags('Subject')
@Controller('subject')
@UseGuards(JwtAuthGuard)
export class SubjectController {
  constructor(private readonly subjectService: SubjectService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new subject' })
  @ApiResponse({
    status: 201,
    description: 'Subject created successfully',
    type: Subject,
  })
  create(
    @Body() createSubjectDto: CreateSubjectDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set createdBy from user ID
    createSubjectDto.createdBy = req.user.id;

    // If user has an etablissementId and none is provided in the DTO, use the user's
    if (!createSubjectDto.etablissementId && req.user?.etablissementId) {
      createSubjectDto.etablissementId = req.user.etablissementId;
    }

    return this.subjectService.create(createSubjectDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all subjects' })
  @ApiResponse({
    status: 200,
    description: 'List of subjects',
    type: [Subject],
  })
  @ApiQuery({
    name: 'etablissementId',
    required: false,
    type: String,
    description: 'Filter subjects by establishment ID',
  })
  findAll(
    @Request() req: RequestWithUser,
    @Query('etablissementId') etablissementId?: string,
  ) {
    // If no etablissementId is provided but user has one, use the user's
    if (!etablissementId && req.user?.etablissementId) {
      etablissementId = req.user.etablissementId;
    }

    return this.subjectService.findAll(etablissementId);
  }

  @Get('etablissement/:etablissementId')
  @ApiOperation({ summary: 'Get subjects by establishment ID' })
  @ApiResponse({
    status: 200,
    description: 'List of subjects for the specified establishment',
    type: [Subject],
  })
  findByEtablissement(@Param('etablissementId') etablissementId: string) {
    return this.subjectService.findByEtablissement(etablissementId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a subject by ID' })
  @ApiResponse({
    status: 200,
    description: 'The subject details',
    type: Subject,
  })
  @ApiResponse({ status: 404, description: 'Subject not found' })
  findOne(@Param('id') id: string) {
    return this.subjectService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a subject' })
  @ApiResponse({
    status: 200,
    description: 'Subject updated successfully',
    type: Subject,
  })
  @ApiResponse({ status: 404, description: 'Subject not found' })
  update(
    @Param('id') id: string,
    @Body() updateSubjectDto: UpdateSubjectDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set updatedBy from user ID
    updateSubjectDto.updatedBy = req.user.id;

    // If user has an etablissementId and none is provided in the DTO, use the user's
    if (!updateSubjectDto.etablissementId && req.user?.etablissementId) {
      updateSubjectDto.etablissementId = req.user.etablissementId;
    }

    return this.subjectService.update(id, updateSubjectDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a subject' })
  @ApiResponse({ status: 200, description: 'Subject deleted successfully' })
  @ApiResponse({ status: 404, description: 'Subject not found' })
  remove(@Param('id') id: string) {
    return this.subjectService.remove(id);
  }
}
