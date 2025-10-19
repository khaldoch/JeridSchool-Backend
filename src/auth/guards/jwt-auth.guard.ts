import {
  Injectable,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // Check if the route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If the route is public, allow access without authentication
    if (isPublic) {
      return true;
    }

    // Otherwise, use the standard JWT authentication
    return super.canActivate(context);
  }

  handleRequest(err, user, info, context) {
    // Check if the route is marked as public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Add detailed logging for debugging
    console.log('JWT Auth Guard - handleRequest:', {
      err: err ? err.message : null,
      user: user ? { id: user.id, role: user.role } : null,
      info: info ? info.message : null,
      isPublic: isPublic,
    });

    // If there's an error, log it but don't throw an exception
    if (err) {
      console.error('JWT Auth Guard - Error:', err);
    }

    // If there's no user, log it but don't throw an exception
    if (!user) {
      console.warn('JWT Auth Guard - No user found in token');
    }

    // If the route is public, allow access without a user
    if (isPublic) {
      return user || {}; // Return empty object if no user for public routes
    }

    // If we still don't have a user, throw an unauthorized exception
    if (!user) {
      throw new UnauthorizedException('Invalid or expired token');
    }

    return user;
  }
}
