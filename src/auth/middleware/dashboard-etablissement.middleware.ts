import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '@/gloabal/UserEntity';
import { Etablissement } from '@/modules/etablissement/entities/etablissement.entity';
import { SuperAdminProfile } from '@/modules/user-managment/super-admin/entities/super-admin-profile.entity';

interface RequestWithUser extends Request {
  user?: any;
}

@Injectable()
export class DashboardEtablissementMiddleware implements NestMiddleware {
  private readonly logger = new Logger(DashboardEtablissementMiddleware.name);

  constructor(
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
    @InjectRepository(Etablissement)
    private etablissementRepository: Repository<Etablissement>,
    @InjectRepository(SuperAdminProfile)
    private superAdminProfileRepository: Repository<SuperAdminProfile>,
  ) {}

  async use(req: RequestWithUser, res: Response, next: NextFunction) {
    this.logger.log('[DashboardEtablissementMiddleware] ENTERED');

    if (req.user) {
      this.logger.log(
        `User found in request: ${req.user.id}, role: ${req.user.role}`,
      );
      this.logger.log(`Full user object: ${JSON.stringify(req.user)}`);

      // If etablissementId is already set, we don't need to do anything
      if (req.user.etablissementId) {
        this.logger.log(
          `User already has etablissementId: ${req.user.etablissementId}`,
        );
      }
      // For SuperAdmin users, we need to find an establishment to use
      else if (req.user.role === 'SuperAdmin') {
        try {
          // Find the SuperAdmin profile
          const superAdminProfile =
            await this.superAdminProfileRepository.findOne({
              where: { userId: req.user.id },
              relations: ['etablissements'],
            });

          this.logger.log(
            `SuperAdmin profile: ${JSON.stringify(superAdminProfile)}`,
          );

          if (
            superAdminProfile &&
            superAdminProfile.etablissements &&
            superAdminProfile.etablissements.length > 0
          ) {
            // Use the first establishment
            req.user.etablissementId = superAdminProfile.etablissements[0].id;
            this.logger.log(
              `Set etablissementId for SuperAdmin: ${req.user.etablissementId}`,
            );
          } else {
            // Try to find any establishment associated with this SuperAdmin
            const etablissement = await this.etablissementRepository.findOne({
              where: { superAdminProfileId: superAdminProfile?.id },
            });

            this.logger.log(
              `Direct etablissement query result: ${JSON.stringify(etablissement)}`,
            );

            if (etablissement) {
              req.user.etablissementId = etablissement.id;
              this.logger.log(
                `Set etablissementId from direct query: ${req.user.etablissementId}`,
              );
            } else {
              this.logger.warn('No establishments found for SuperAdmin');

              // As a fallback, get the first establishment in the system
              const firstEtablissement =
                await this.etablissementRepository.findOne({
                  order: { createdAt: 'ASC' },
                });

              if (firstEtablissement) {
                req.user.etablissementId = firstEtablissement.id;
                this.logger.log(
                  `Set etablissementId to first available: ${req.user.etablissementId}`,
                );
              } else {
                this.logger.error('No establishments found in the system');
              }
            }
          }
        } catch (error) {
          this.logger.error(
            `Error finding establishments for SuperAdmin: ${error.message}`,
          );
        }
      }
      // For other user types, try to get the etablissementId from the user entity
      else if (!req.user.etablissementId) {
        try {
          const user = await this.userRepository.findOne({
            where: { id: req.user.id },
          });

          this.logger.log(`User entity from DB: ${JSON.stringify(user)}`);

          if (user && user.etablissementId) {
            req.user.etablissementId = user.etablissementId;
            this.logger.log(
              `Set etablissementId from user entity: ${req.user.etablissementId}`,
            );
          } else {
            this.logger.warn(
              `No etablissementId found for user ${req.user.id}`,
            );

            // Try to find the user's profile based on role
            if (req.user.role === 'Teacher') {
              const teacher = await this.userRepository.query(
                `SELECT "etablissementId" FROM teacher_profile WHERE "userId" = $1`,
                [req.user.id],
              );

              this.logger.log(
                `Teacher profile query result: ${JSON.stringify(teacher)}`,
              );

              if (teacher && teacher.length > 0 && teacher[0].etablissementId) {
                req.user.etablissementId = teacher[0].etablissementId;
                this.logger.log(
                  `Set etablissementId from teacher profile: ${req.user.etablissementId}`,
                );
              }
            } else if (req.user.role === 'Admin') {
              const admin = await this.userRepository.query(
                `SELECT "etablissementId" FROM admin_profile WHERE "userId" = $1`,
                [req.user.id],
              );

              this.logger.log(
                `Admin profile query result: ${JSON.stringify(admin)}`,
              );

              if (admin && admin.length > 0 && admin[0].etablissementId) {
                req.user.etablissementId = admin[0].etablissementId;
                this.logger.log(
                  `Set etablissementId from admin profile: ${req.user.etablissementId}`,
                );
              }
            }

            // If still no etablissementId, use the first one in the system as fallback
            if (!req.user.etablissementId) {
              const firstEtablissement =
                await this.etablissementRepository.findOne({
                  order: { createdAt: 'ASC' },
                });

              if (firstEtablissement) {
                req.user.etablissementId = firstEtablissement.id;
                this.logger.log(
                  `Set etablissementId to first available as fallback: ${req.user.etablissementId}`,
                );
              }
            }
          }
        } catch (error) {
          this.logger.error(`Error finding user: ${error.message}`);
        }
      }
    } else {
      this.logger.warn('No user found in request');
    }

    // Final check - if we still don't have an etablissementId, create a fake one
    if (req.user && !req.user.etablissementId) {
      this.logger.warn('Still no etablissementId found, using a default one');
      req.user.etablissementId = '00000000-0000-0000-0000-000000000001';
    }

    this.logger.log(`Final user object: ${JSON.stringify(req.user)}`);
    next();
    this.logger.log('[DashboardEtablissementMiddleware] EXIT');
  }
}
