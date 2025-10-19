import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Req,
  ForbiddenException,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { CardService } from './card.service';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { Card } from './entities/card.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/decorators/roles.decorator';
import { Role } from '../../auth/enums/role.enum';
import { RequestWithUser } from '../../auth/middleware/user-info.middleware';
import { Response } from 'express';

@ApiTags('Cards')
@Controller()
@ApiBearerAuth()
export class CardController {
  constructor(private readonly cardService: CardService) {}

  // Establishment card endpoints
  @Post('establishments/:establishmentId/card')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Create a new card for an establishment' })
  @ApiParam({
    name: 'establishmentId',
    description: 'Establishment ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: CreateCardDto })
  @ApiResponse({
    status: 201,
    description: 'The card has been successfully created.',
    type: Card,
  })
  createForEstablishment(
    @Param('establishmentId') establishmentId: string,
    @Body() createCardDto: CreateCardDto,
    @Req() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Set the establishment ID from the URL parameter
    createCardDto.etablissementId = establishmentId;

    return this.cardService.create(
      createCardDto,
      req.user.id,
      req.user.role,
      req.user.etablissementId,
    );
  }

  @Get('establishments/:establishmentId/card')
  @ApiOperation({ summary: 'Get card for a specific establishment' })
  @ApiParam({
    name: 'establishmentId',
    description: 'Establishment ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the card for the specified establishment.',
    type: Card,
  })
  async getEstablishmentCard(
    @Param('establishmentId') establishmentId: string,
  ) {
    const cards =
      await this.cardService.findAllByEtablissement(establishmentId);
    // Return the first card or null if no cards exist
    return cards.length > 0 ? cards[0] : null;
  }

  @Patch('establishments/:establishmentId/card')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Update card for an establishment' })
  @ApiParam({
    name: 'establishmentId',
    description: 'Establishment ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiBody({ type: UpdateCardDto })
  @ApiResponse({
    status: 200,
    description: 'The card has been successfully updated.',
    type: Card,
  })
  async updateEstablishmentCard(
    @Param('establishmentId') establishmentId: string,
    @Body() updateCardDto: UpdateCardDto,
    @Req() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    const cards =
      await this.cardService.findAllByEtablissement(establishmentId);

    if (cards.length === 0) {
      // If no card exists, create one
      const createCardDto = new CreateCardDto();
      createCardDto.themeNumber = updateCardDto.themeNumber;
      createCardDto.colorNumber = updateCardDto.colorNumber;
      createCardDto.preferences = updateCardDto.preferences;
      createCardDto.etablissementId = establishmentId;

      return this.cardService.create(
        createCardDto,
        req.user.id,
        req.user.role,
        req.user.etablissementId,
      );
    }

    // Update the first card
    return this.cardService.update(
      cards[0].id,
      updateCardDto,
      req.user.id,
      req.user.role,
      req.user.etablissementId,
    );
  }

  @Delete('establishments/:establishmentId/card')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  @ApiOperation({ summary: 'Delete card for an establishment' })
  @ApiParam({
    name: 'establishmentId',
    description: 'Establishment ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'The card has been successfully deleted.',
  })
  async deleteEstablishmentCard(
    @Param('establishmentId') establishmentId: string,
    @Req() req: RequestWithUser,
  ) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    const cards =
      await this.cardService.findAllByEtablissement(establishmentId);

    if (cards.length > 0) {
      await this.cardService.remove(
        cards[0].id,
        req.user.role,
        req.user.etablissementId,
      );
    }

    return { message: 'Card deleted successfully' };
  }

  // User card endpoints
  @Get('users/:userId/card')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.STUDENT)
  @ApiOperation({ summary: 'Generate a card for a specific user' })
  @ApiParam({
    name: 'userId',
    description: 'User ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns HTML for the user card',
    type: String,
  })
  async generateUserCard(@Param('userId') userId: string) {
    return this.cardService.generateUserCard(userId);
  }

  @Get('users/:userId/card/download')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.STUDENT)
  @ApiOperation({ summary: 'Download card as PDF for a specific user' })
  @ApiParam({
    name: 'userId',
    description: 'User ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns PDF file for the user card',
  })
  async downloadUserCard(
    @Param('userId') userId: string,
    @Res() res: Response,
  ) {
    const pdfBuffer = await this.cardService.generateUserCardPDF(userId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=user-card-${userId}.pdf`,
    );
    res.send(pdfBuffer);
  }

  // Legacy endpoints for backward compatibility
  @Get('cards')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.SUPER_ADMIN, Role.TEACHER, Role.STUDENT)
  @ApiOperation({ summary: 'Get all cards' })
  @ApiResponse({
    status: 200,
    description: 'Return all cards based on user role.',
    type: [Card],
  })
  findAll(@Req() req: RequestWithUser) {
    if (!req.user) {
      throw new ForbiddenException('User not authenticated');
    }

    return this.cardService.findAll(req.user.role, req.user.etablissementId);
  }

  @Get('cards/etablissement/:id')
  @ApiOperation({ summary: 'Get all cards for a specific establishment' })
  @ApiParam({
    name: 'id',
    description: 'Establishment ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return all cards for the specified establishment.',
    type: [Card],
  })
  findAllByEtablissement(@Param('id') id: string) {
    return this.cardService.findAllByEtablissement(id);
  }

  @Get('cards/:id')
  @ApiOperation({ summary: 'Get a card by ID' })
  @ApiParam({
    name: 'id',
    description: 'Card ID',
    type: 'string',
    format: 'uuid',
  })
  @ApiResponse({
    status: 200,
    description: 'Return the card with the specified ID.',
    type: Card,
  })
  findOne(@Param('id') id: string) {
    return this.cardService.findOne(id);
  }
}
