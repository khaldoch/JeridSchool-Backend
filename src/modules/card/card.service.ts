import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Card } from './entities/card.entity';
import { CreateCardDto } from './dto/create-card.dto';
import { UpdateCardDto } from './dto/update-card.dto';
import { Role } from '../../auth/enums/role.enum';
import { EtablissementService } from '../etablissement/etablissement.service';

@Injectable()
export class CardService {
  constructor(
    @InjectRepository(Card)
    private cardRepository: Repository<Card>,
    private etablissementService: EtablissementService,
  ) {}

  async create(
    createCardDto: CreateCardDto,
    userId: string,
    userRole: Role,
    userEtablissementId?: string,
  ): Promise<Card> {
    // Determine the establishment ID based on user role and provided data
    let etablissementId = createCardDto.etablissementId;

    // For ADMIN, use their associated establishment
    if (userRole === Role.ADMIN) {
      if (!userEtablissementId) {
        throw new BadRequestException(
          'Admin user must be associated with an establishment',
        );
      }
      etablissementId = userEtablissementId;
    }

    // For SUPER_ADMIN, they must provide an establishment ID
    if (userRole === Role.SUPER_ADMIN && !etablissementId) {
      throw new BadRequestException(
        'Establishment ID is required for super admin users',
      );
    }

    // Verify the establishment exists
    await this.etablissementService.findOne(etablissementId);

    // Check if a card already exists for this establishment
    const existingCards = await this.findAllByEtablissement(etablissementId);
    if (existingCards.length > 0) {
      throw new BadRequestException(
        'A card already exists for this establishment. Use PATCH to update it.',
      );
    }

    // Create the card
    const card = this.cardRepository.create({
      themeNumber: createCardDto.themeNumber || 1,
      colorNumber: createCardDto.colorNumber || 1,
      preferences: createCardDto.preferences || {},
      etablissementId,
      createdBy: userId,
      updatedBy: userId,
    });

    return this.cardRepository.save(card);
  }

  async findAll(userRole: Role, userEtablissementId?: string): Promise<Card[]> {
    // For SUPER_ADMIN, return all cards
    if (userRole === Role.SUPER_ADMIN) {
      return this.cardRepository.find({
        order: { createdAt: 'DESC' },
      });
    }

    // For ADMIN, return cards for their establishment
    if (userRole === Role.ADMIN) {
      if (!userEtablissementId) {
        throw new BadRequestException(
          'Admin user must be associated with an establishment',
        );
      }
      return this.cardRepository.find({
        where: { etablissementId: userEtablissementId },
        order: { createdAt: 'DESC' },
      });
    }

    // For other roles, return all cards
    return this.cardRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  async findAllByEtablissement(etablissementId: string): Promise<Card[]> {
    // Verify the establishment exists
    await this.etablissementService.findOne(etablissementId);

    return this.cardRepository.find({
      where: { etablissementId },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Card> {
    const card = await this.cardRepository.findOne({
      where: { id },
    });

    if (!card) {
      throw new NotFoundException(`Card with ID "${id}" not found`);
    }

    return card;
  }

  async update(
    id: string,
    updateCardDto: UpdateCardDto,
    userId: string,
    userRole: Role,
    userEtablissementId?: string,
  ): Promise<Card> {
    const card = await this.findOne(id);

    // Check permissions
    if (
      userRole === Role.ADMIN &&
      card.etablissementId !== userEtablissementId
    ) {
      throw new ForbiddenException(
        'You do not have permission to update this card',
      );
    }

    // Update the card
    const updatedCard = {
      ...card,
      themeNumber:
        updateCardDto.themeNumber !== undefined
          ? updateCardDto.themeNumber
          : card.themeNumber,
      colorNumber:
        updateCardDto.colorNumber !== undefined
          ? updateCardDto.colorNumber
          : card.colorNumber,
      updatedBy: userId,
    };

    // Handle preferences update - merge with existing preferences
    if (updateCardDto.preferences) {
      updatedCard.preferences = {
        ...card.preferences,
        ...updateCardDto.preferences,
      };

      // Handle nested objects like theme and customFields
      if (updateCardDto.preferences.theme && card.preferences.theme) {
        updatedCard.preferences.theme = {
          ...card.preferences.theme,
          ...updateCardDto.preferences.theme,
        };
      }

      if (
        updateCardDto.preferences.customFields &&
        card.preferences.customFields
      ) {
        updatedCard.preferences.customFields = {
          ...card.preferences.customFields,
          ...updateCardDto.preferences.customFields,
        };
      }
    }

    // Ensure etablissementId cannot be changed
    updatedCard.etablissementId = card.etablissementId;

    return this.cardRepository.save(updatedCard);
  }

  async remove(
    id: string,
    userRole: Role,
    userEtablissementId?: string,
  ): Promise<void> {
    const card = await this.findOne(id);

    // Check permissions
    if (
      userRole === Role.ADMIN &&
      card.etablissementId !== userEtablissementId
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this card',
      );
    }

    await this.cardRepository.remove(card);
  }

  // User card generation methods
  async generateUserCard(userId: string): Promise<string> {
    // TODO: Implement actual user lookup and card generation
    // This is a placeholder implementation
    // 1. Find the user
    // const user = await this.userRepository.findOne({ where: { id: userId } });
    // if (!user) {
    //   throw new NotFoundException(`User with ID "${userId}" not found`);
    // }

    // 2. Find the establishment card for the user's establishment
    // const cards = await this.findAllByEtablissement(user.etablissementId);
    // if (cards.length === 0) {
    //   throw new NotFoundException(`No card template found for the user's establishment`);
    // }

    // 3. Generate HTML for the card
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>User Card</title>
        <style>
          .card {
            width: 350px;
            height: 200px;
            border-radius: 10px;
            background-color: #f5f5f5;
            padding: 20px;
            box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
            font-family: Arial, sans-serif;
          }
          .card-header {
            display: flex;
            justify-content: space-between;
            margin-bottom: 20px;
          }
          .card-logo {
            width: 60px;
            height: 60px;
            background-color: #ddd;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .card-title {
            font-size: 18px;
            font-weight: bold;
          }
          .card-info {
            margin-top: 10px;
          }
          .card-info p {
            margin: 5px 0;
          }
          .card-footer {
            margin-top: 20px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="card-header">
            <div class="card-logo">LOGO</div>
            <div class="card-title">Student ID Card</div>
          </div>
          <div class="card-info">
            <p><strong>Name:</strong> John Doe</p>
            <p><strong>ID:</strong> ${userId}</p>
            <p><strong>Establishment:</strong> Example School</p>
            <p><strong>Valid until:</strong> DEC 2024</p>
          </div>
          <div class="card-footer">
            <p>This card is the property of Example School.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  }

  async generateUserCardPDF(userId: string): Promise<Buffer> {
    // TODO: Implement actual PDF generation
    // This is a placeholder implementation

    // 1. Generate HTML
    const html = await this.generateUserCard(userId);

    // 2. Convert HTML to PDF
    // In a real implementation, you would use a library like puppeteer or html-pdf
    // For now, we'll just return a placeholder buffer

    return Buffer.from('PDF content would be generated here');

    // Example with puppeteer (you would need to install it):
    // const browser = await puppeteer.launch();
    // const page = await browser.newPage();
    // await page.setContent(html);
    // const pdf = await page.pdf({ format: 'A4' });
    // await browser.close();
    // return pdf;
  }
}
