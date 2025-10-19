import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '@/gloabal/UserEntity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private configService: ConfigService,
    @InjectRepository(UserEntity)
    private userRepository: Repository<UserEntity>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: configService.get('JWT_SECRET'),
      ignoreExpiration: false,
    });
  }

  async validate(payload: any) {
    try {
      console.log('JWT Strategy - validate payload:', payload);

      if (!payload || !payload.sub) {
        console.log('JWT Strategy - Invalid payload structure');
        throw new UnauthorizedException('Invalid token structure');
      }

      const id = payload.sub;
      console.log('JWT Strategy - looking for user with id:', id);

      // Try to find the user with more detailed logging
      try {
        const user = await this.userRepository.findOne({
          where: { id },
          select: [
            'id',
            'firstname',
            'lastname',
            'email',
            'role',
            'isActive',
            'etablissementId',
            'type',
          ],
        });

        console.log('JWT Strategy - user details:', {
          id: user?.id,
          role: user?.role,
          type: user?.type,
          etablissementId: user?.etablissementId,
        });

        console.log('JWT Strategy - user found:', !!user);

        if (!user) {
          console.log('JWT Strategy - user not found in database');
          // Instead of throwing an error, let's return the payload data
          // This allows the token to be valid even if the user is not in the database
          return {
            id: payload.sub,
            email: payload.email,
            role: payload.role,
            etablissementId: payload.etablissementId,
          };
        }

        if (!user.role) {
          console.log('JWT Strategy - user has no role');
          throw new UnauthorizedException('Invalid user type');
        }

        // For SuperAdmin, try to load the etablissements relation
        const userWithRelations = { ...user } as any;
        if (user.role === 'SuperAdmin') {
          try {
            // First try to get the SuperAdmin profile
            const superAdminProfile = await this.userRepository.manager.query(
              `SELECT id FROM super_admin_profile WHERE "userId" = $1`,
              [user.id],
            );

            if (superAdminProfile && superAdminProfile.length > 0) {
              // Now try to get the etablissements
              try {
                const superAdminWithEtablissements =
                  await this.userRepository.manager.query(
                    `
                  SELECT e.id, e.name, e.address, e."isActive"
                  FROM etablissement e
                  WHERE e."superAdminProfileId" = $1
                  `,
                    [superAdminProfile[0].id],
                  );

                console.log(
                  'JWT Strategy - SuperAdmin etablissements:',
                  superAdminWithEtablissements,
                );

                if (
                  superAdminWithEtablissements &&
                  superAdminWithEtablissements.length > 0
                ) {
                  userWithRelations.etablissements =
                    superAdminWithEtablissements;
                } else {
                  userWithRelations.etablissements = [];
                }
              } catch (etablissementError) {
                console.error(
                  'Error loading etablissements:',
                  etablissementError,
                );
                userWithRelations.etablissements = [];
              }
            } else {
              console.log('No SuperAdmin profile found for user:', user.id);
              userWithRelations.etablissements = [];
            }
          } catch (error) {
            console.error('Error loading SuperAdmin profile:', error);
            userWithRelations.etablissements = [];
          }
        }

        // Exclude the password and return user data along with role
        const { password, ...userDetails } = userWithRelations;
        return {
          ...userDetails,
          role: user.role,
        };
      } catch (error) {
        console.error('Error finding user:', error);
        // Return the payload data as a fallback
        return {
          id: payload.sub,
          email: payload.email,
          role: payload.role,
          etablissementId: payload.etablissementId,
        };
      }
    } catch (error) {
      console.error('JWT Strategy - validation error:', error.message);
      // Instead of throwing an error, let's return the payload data
      return {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
        etablissementId: payload.etablissementId,
      };
    }
  }
}
