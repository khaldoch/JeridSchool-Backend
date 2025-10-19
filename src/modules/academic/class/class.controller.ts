import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Request,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ClassService } from './class.service';
import { CreateClassDto } from './dto/create-class.dto';
import { UpdateClassDto } from './dto/update-class.dto';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@ApiTags('Class')
@Controller('class')
export class ClassController {
  constructor(private readonly classService: ClassService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new class' })
  @ApiResponse({ status: 201, description: 'Class created successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid input.' })
  create(
    @Body() createClassDto: CreateClassDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set createdBy from user ID
    createClassDto.createdBy = req.user.id;

    // Get etablissementId from middleware
    const etablissementId = req.user.etablissementId;

    return this.classService.create(createClassDto, etablissementId);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve all classes' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved all classes.',
  })
  findAll(@Request() req: RequestWithUser) {
    // Get etablissementId from middleware
    const etablissementId = req.user?.etablissementId;

    return this.classService.findAll(etablissementId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve a class by ID' })
  @ApiResponse({
    status: 200,
    description: 'Successfully retrieved the class.',
  })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  findOne(@Param('id') id: string, @Request() req: RequestWithUser) {
    // Get etablissementId from middleware
    const etablissementId = req.user?.etablissementId;

    return this.classService.findOne(id, etablissementId);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a class by ID' })
  @ApiResponse({ status: 200, description: 'Class updated successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  update(
    @Param('id') id: string,
    @Body() updateClassDto: UpdateClassDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Set updatedBy from user ID
    updateClassDto.updatedBy = req.user.id;

    // Get etablissementId from middleware
    const etablissementId = req.user.etablissementId;

    return this.classService.update(id, updateClassDto, etablissementId);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a class by ID' })
  @ApiResponse({ status: 200, description: 'Class deleted successfully.' })
  @ApiResponse({ status: 404, description: 'Class not found.' })
  remove(@Param('id') id: string, @Request() req: RequestWithUser) {
    // Get etablissementId from middleware
    const etablissementId = req.user?.etablissementId;

    return this.classService.remove(id, etablissementId);
  }
}
