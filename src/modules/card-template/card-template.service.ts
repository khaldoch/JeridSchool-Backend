import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CardTemplate } from './entities/card-template.entity';
import { CreateCardTemplateDto } from './dto/create-card-template.dto';
import { UpdateCardTemplateDto } from './dto/update-card-template.dto';
import { User } from '../../gloabal/User.entity';
import { Etablissement } from '../../modules/etablissement/entities/etablissement.entity';
import { AuthService } from '../../auth/auth.service';

@Injectable()
export class CardTemplateService {
  constructor(
    @InjectRepository(CardTemplate)
    private cardTemplateRepository: Repository<CardTemplate>,
    private readonly authService: AuthService, //
  ) {}

  async create(
    createDto: CreateCardTemplateDto,
    userId?: string,
    userRole?: string,
    userEtablissementId?: string,
  ): Promise<CardTemplate> {
    // Handle establishment ID based on user role
    if (userRole === 'Admin') {
      if (!userEtablissementId) {
        throw new BadRequestException(
          'Admin user is not associated with an establishment. Please contact a SuperAdmin to assign you to an establishment.',
        );
      }
      // Override any provided etablissementId with the admin's establishment
      createDto.etablissementId = userEtablissementId;
    } else if (userRole === 'SuperAdmin') {
      // For SUPER_ADMIN, ensure they have an establishment ID
      if (!createDto.etablissementId) {
        throw new BadRequestException(
          'Establishment ID is required for SuperAdmin when not associated with any establishment',
        );
      }
    }

    // Check if template exists for the same establishment
    const existingTemplate = await this.cardTemplateRepository.findOne({
      where: { etablissementId: createDto.etablissementId },
    });

    if (existingTemplate) {
      // Update the existing template
      Object.assign(existingTemplate, createDto);
      return this.cardTemplateRepository.save(existingTemplate);
    }

    // Create new template if it doesn't exist
    const template = this.cardTemplateRepository.create(createDto);
    return this.cardTemplateRepository.save(template);
  }

  async findAll(): Promise<CardTemplate[]> {
    return this.cardTemplateRepository.find();
  }

  async findOne(id: string): Promise<CardTemplate> {
    const template = await this.cardTemplateRepository.findOne({
      where: { id },
    });
    if (!template) throw new NotFoundException('CardTemplate not found');
    return template;
  }

  async findOneByEtablissement(etablissementId: string): Promise<CardTemplate> {
    const template = await this.cardTemplateRepository.findOne({
      where: { etablissementId },
    });
    if (!template)
      throw new NotFoundException(
        'CardTemplate not found for this establishment',
      );
    return template;
  }

  async update(
    id: string,
    updateDto: UpdateCardTemplateDto,
  ): Promise<CardTemplate> {
    const template = await this.findOne(id);
    Object.assign(template, updateDto);
    return this.cardTemplateRepository.save(template);
  }

  async updateByEtablissement(
    etablissementId: string,
    updateDto: UpdateCardTemplateDto,
  ): Promise<CardTemplate> {
    const template = await this.findOneByEtablissement(etablissementId);
    Object.assign(template, updateDto);
    return this.cardTemplateRepository.save(template);
  }

  async remove(id: string): Promise<void> {
    const template = await this.findOne(id);
    await this.cardTemplateRepository.remove(template);
  }

  async removeByEtablissement(etablissementId: string): Promise<void> {
    const template = await this.findOneByEtablissement(etablissementId);
    await this.cardTemplateRepository.remove(template);
  }

  async getUserCardWithTemplate(jwt: string): Promise<any> {
    try {
      // Extract the JWT from the Authorization header
      if (!jwt) {
        throw new UnauthorizedException('Missing authorization header');
      }

      const token = jwt.split(' ')[1]; // Format: "Bearer <JWT>"
      if (!token) {
        throw new UnauthorizedException('Invalid authorization format');
      }

      // Decode JWT and get user (you'll need to inject AuthService)
      const user = await this.authService.decodeJwtAndGetUser(token);

      // Get establishment details
      const etablissementRepository =
        this.cardTemplateRepository.manager.getRepository(Etablissement);
      const establishment = await etablissementRepository.findOne({
        where: { id: user.etablissementId },
      });

      // Get template for user's establishment
      const template = await this.cardTemplateRepository.findOne({
        where: { etablissementId: user.etablissementId },
      });

      if (!template) {
        throw new NotFoundException(
          'No card template found for this establishment',
        );
      }

      // Replace template variables with user data
      let configString = JSON.stringify(template.config);

      // Replace all variables
      configString = configString
        .replace(/\{user\.firstname\}/g, user.firstname)
        .replace(/\{user\.lastname\}/g, user.lastname)
        .replace(/\{user\.id\}/g, user.id)
        .replace(/\{user\.email\}/g, user.email)
        .replace(/\{user\.phone\}/g, user.phone || '')
        .replace(/\{user\.address\}/g, user.address || '')
        .replace(/\{user\.role\}/g, user.role || '')
        .replace(/\{userAvatar\}/g, user.avatar)
        .replace(/\{userName\}/g, `${user.firstname} ${user.lastname}`)
        .replace(
          /\{establishmentName\}/g,
          establishment?.name || 'Establishment',
        )
        .replace(/\{establishmentLogo\}/g, establishment?.logo || '')
        .replace(/\{qrCode\}/g, `/public/users/${user.id}`)
        .replace(
          /\{qrCodeSize\}/g,
          (template.config.customFields?.qrCodeSize || 100).toString(),
        )
        .replace(
          /\{qrCodePosition\}/g,
          JSON.stringify(
            template.config.customFields?.qrCodePosition || { x: 0, y: 0 },
          ),
        );

      // Parse back to JSON
      const populatedConfig = JSON.parse(configString);

      return {
        ...template,
        config: populatedConfig,
        establishmentLogo: establishment?.logo || null,
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to process card template');
    }
  }
}
