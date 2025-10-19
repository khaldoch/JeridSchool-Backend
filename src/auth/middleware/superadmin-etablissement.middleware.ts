import {
  Injectable,
  NestMiddleware,
  BadRequestException,
  Inject,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { getRepository } from 'typeorm';
import { SuperAdmin } from '@/modules/user-managment/super-admin/entities/super-admin.entity';

interface RequestWithUser extends Request {
  user?: any;
}

@Injectable()
export class SuperAdminEtablissementMiddleware implements NestMiddleware {
  async use(req: RequestWithUser, res: Response, next: NextFunction) {
    console.log('[SuperAdminEtablissementMiddleware] ENTERED');
    if (req.user && req.user.role === 'SuperAdmin') {
      console.log('[SuperAdminEtablissementMiddleware] req.user:', req.user);
      if (!req.body.etablissementId) {
        const etablissements = req.user.etablissements || [];
        if (Array.isArray(etablissements) && etablissements.length > 0) {
          req.body.etablissementId = etablissements[0].id;
          console.log(
            '[SuperAdminEtablissementMiddleware] set etablissementId from req.user:',
            req.body.etablissementId,
          );
        } else {
          console.error(
            '[SuperAdminEtablissementMiddleware] No etablissements found for SuperAdmin in req.user',
          );
          throw new BadRequestException(
            'SuperAdmin has no associated etablissements. Please create an establishment first.',
          );
        }
      }
    }
    next();
    console.log('[SuperAdminEtablissementMiddleware] EXIT');
  }
}
