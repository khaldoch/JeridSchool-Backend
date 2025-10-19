import { User } from '@/gloabal/User.entity';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

// Extend the Request interface to include user property
export interface RequestWithUser extends Request {
  user?: User;
}
@Injectable()
export class UserInfoMiddleware implements NestMiddleware {
  use(req: RequestWithUser, res: Response, next: NextFunction) {
    // Get user from JWT payload (already attached by JwtStrategy)
    const user = req.user;

    // Just pass the user information along
    if (user) {
      req.user = user;
    }

    // Always call next() to continue the request chain
    next();
  }
}
