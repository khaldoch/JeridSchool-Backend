import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Headers,
  UseGuards,
  Request,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
  ApiHeader,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../auth/enums/role.enum';
import { CardTemplateService } from './card-template.service';
import { CreateCardTemplateDto } from './dto/create-card-template.dto';
import { UpdateCardTemplateDto } from './dto/update-card-template.dto';
import { CardTemplate } from './entities/card-template.entity';
import { RequestWithUser } from '@/auth/middleware/user-info.middleware';

@ApiTags('Card Templates')
@Controller('card-templates')
export class CardTemplateController {
  constructor(private readonly cardTemplateService: CardTemplateService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.SUPER_ADMIN, Role.ADMIN)
  @ApiOperation({ summary: 'Create a new card template' })
  @ApiBody({ type: CreateCardTemplateDto })
  @ApiResponse({ status: 201, type: CardTemplate })
  @ApiResponse({
    status: 400,
    description: 'Bad request when establishment ID is missing or invalid',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized when user is not authenticated',
  })
  create(
    @Body() createDto: CreateCardTemplateDto,
    @Request() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Log the user's role and establishment ID for debugging
    console.log('User role:', req.user.role);
    console.log('User etablissementId:', req.user.etablissementId);

    // For ADMIN role, always use their establishment ID
    if (req.user.role === Role.ADMIN) {
      // Check if the admin has an establishment ID
      if (!req.user.etablissementId) {
        console.error('Admin user has no etablissementId:', req.user);
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }

      // Override any provided etablissementId with the admin's establishment
      createDto.etablissementId = req.user.etablissementId;
      console.log('Using admin etablissementId:', createDto.etablissementId);
    } else if (req.user.role === Role.SUPER_ADMIN) {
      // For SUPER_ADMIN, use their establishment if provided and no other is specified
      if (!createDto.etablissementId) {
        // If they have etablissements in their user object, use the first one
        const etablissements = (req.user as any).etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          createDto.etablissementId = etablissements[0].id;
          console.log(
            'Using superadmin etablissementId from etablissements array:',
            createDto.etablissementId,
          );
        } else {
          // If no establishment ID is provided or available
          throw new BadRequestException(
            'Establishment ID is required for SuperAdmin when not associated with any establishment',
          );
        }
      }
    } else {
      // For other roles
      if (!createDto.etablissementId) {
        throw new BadRequestException('Establishment ID is required');
      }
    }

    return this.cardTemplateService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all card templates' })
  @ApiResponse({ status: 200, type: [CardTemplate] })
  findAll() {
    return this.cardTemplateService.findAll();
  }

  @Get('user/')
  @ApiOperation({ summary: 'Get user card with populated template' })
  @ApiHeader({
    name: 'Authorization',
    description: 'Bearer token for authentication. Format: "Bearer <JWT>"',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Card template with user data populated',
    type: CardTemplate,
  })
  @ApiResponse({ status: 401, description: 'Invalid or missing JWT.' })
  @ApiResponse({
    status: 404,
    description: 'Template not found for user establishment.',
  })
  async getUserCardWithTemplate(
    @Headers('authorization') authorization: string,
  ) {
    return this.cardTemplateService.getUserCardWithTemplate(authorization);
  }

  @Get(':etablissementId')
  @ApiOperation({ summary: 'Get a card template by establishment ID' })
  @ApiParam({
    name: 'etablissementId',
    type: 'string',
    description: 'ID of the establishment',
  })
  @ApiResponse({ status: 200, type: CardTemplate })
  findOneByEtablissement(@Param('etablissementId') etablissementId: string) {
    return this.cardTemplateService.findOneByEtablissement(etablissementId);
  }

  @Patch(':etablissementId')
  @ApiOperation({ summary: 'Update a card template by establishment ID' })
  @ApiParam({
    name: 'etablissementId',
    type: 'string',
    description: 'ID of the establishment',
  })
  @ApiBody({ type: UpdateCardTemplateDto })
  @ApiResponse({ status: 200, type: CardTemplate })
  updateByEtablissement(
    @Param('etablissementId') etablissementId: string,
    @Body() updateDto: UpdateCardTemplateDto,
  ) {
    return this.cardTemplateService.updateByEtablissement(
      etablissementId,
      updateDto,
    );
  }

  @Delete(':etablissementId')
  @ApiOperation({ summary: 'Delete a card template by establishment ID' })
  @ApiParam({
    name: 'etablissementId',
    type: 'string',
    description: 'ID of the establishment',
  })
  @ApiResponse({ status: 204 })
  removeByEtablissement(@Param('etablissementId') etablissementId: string) {
    return this.cardTemplateService.removeByEtablissement(etablissementId);
  }
}
