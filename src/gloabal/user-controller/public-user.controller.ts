import { Controller, Get, Param } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Public } from '@/auth/decorators/public.decorator';
import { UserEntity } from '../UserEntity';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { Card } from '@/modules/card/entities/card.entity';
import { UserRepository } from '../user.repository';
import { Role } from '../../auth/enums/role.enum';

@Controller('public/users')
export class PublicUserController {
  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(Etablissement)
    private readonly etablissementRepository: Repository<Etablissement>,
    @InjectRepository(Card)
    private readonly cardRepository: Repository<Card>,
    private readonly userRepo: UserRepository, // Inject UserRepository to access role-specific methods
  ) {}

  @Public()
  @Get(':userId')
  async getPublicUser(@Param('userId') userId: string) {
    try {
      // First try to find a basic user
      let user = await this.userRepository.findOne({
        where: { id: userId },
        select: [
          'id',
          'firstname',
          'lastname',
          'role',
          'avatar',
          'etablissementId',
          'createdAt',
          'cin',
        ],
      });

      if (!user) {
        return {
          success: false,
          message: 'User not found',
        };
      }

      // If we found a user, check if they have a specialized profile
      let specializedUser = null;
      switch (user.role) {
        case Role.TEACHER:
          specializedUser = await this.userRepo.findTeacherById(userId);
          break;
        case Role.STUDENT:
          specializedUser = await this.userRepo.findStudentById(userId);
          break;
        case Role.PARENT:
          specializedUser = await this.userRepo.findParentById(userId);
          break;
        case Role.ADMIN:
          specializedUser = await this.userRepo.findAdminById(userId);
          break;
        case Role.SUPER_ADMIN:
          specializedUser = await this.userRepo.findSuperAdminById(userId);
          break;
        case Role.JERID_SCHOOL_ADMIN:
          specializedUser =
            await this.userRepo.findJeridSchoolAdminById(userId);
          break;
      }

      // If we found a specialized user, merge the data
      if (specializedUser) {
        user = {
          ...user,
          firstname: specializedUser.firstname || user.firstname,
          lastname: specializedUser.lastname || user.lastname,
          avatar: specializedUser.avatar || user.avatar,
          etablissementId:
            specializedUser.etablissementId || user.etablissementId,
        };
      }

      // Fetch etablissement if exists
      let etablissement = null;
      try {
        if (user.etablissementId) {
          etablissement = await this.etablissementRepository.findOne({
            where: { id: user.etablissementId },
            select: ['id', 'name', 'logo'],
          });
        }
      } catch (error) {
        console.error('Error fetching etablissement:', error);
      }

      // Fetch card if etablissement exists
      let card = null;
      try {
        if (user.etablissementId) {
          card = await this.cardRepository.findOne({
            where: { etablissementId: user.etablissementId },
            order: { createdAt: 'DESC' },
            select: ['createdAt'],
          });
        }
      } catch (error) {
        console.error('Error fetching card:', error);
      }

      // Build card info with null checks
      const issueDate =
        card?.createdAt?.toISOString() || user.createdAt?.toISOString() || null;
      const cardNumber = etablissement
        ? `${etablissement.name}-${(issueDate || '').slice(0, 4)}-${user.cin || user.id.slice(-4)}`
        : null;

      // Return response with null checks
      return {
        success: true,
        data: {
          id: user.id,
          firstname: user.firstname || '',
          lastname: user.lastname || '',
          fullname: `${user.firstname || ''} ${user.lastname || ''}`.trim(),
          role: user.role || '',
          avatar: user.avatar || null,
          etablissement: etablissement
            ? {
                id: etablissement.id,
                name: etablissement.name,
                logo: etablissement.logo || null,
              }
            : null,
          cardInfo: {
            issueDate: issueDate,
            cardNumber: cardNumber,
          },
        },
      };
    } catch (error) {
      console.error('Error in getPublicUser:', error);
      return {
        success: false,
        message: 'An error occurred while fetching user data',
      };
    }
  }
}
