import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Debug log for roles
    console.log('RolesGuard - requiredRoles:', requiredRoles);
    const { user } = context.switchToHttp().getRequest();
    console.log(
      'RolesGuard - user:',
      user ? { id: user.id, role: user.role } : null,
    );

    // If no roles are required, allow access
    if (!requiredRoles || requiredRoles.length === 0) {
      console.log('RolesGuard - No roles required, allowing access');
      return true;
    }

    // Ensure user exists and has a role
    if (!user) {
      console.log('RolesGuard - No user found, denying access');
      return false;
    }

    if (!user.role) {
      console.log('RolesGuard - User has no role, denying access');
      return false;
    }

    // Check if user's role is in the required roles list
    const hasRole = requiredRoles.includes(user.role);
    console.log(
      `RolesGuard - User role ${user.role} ${hasRole ? 'matches' : 'does not match'} required roles`,
    );

    // For SuperAdmin, always allow access
    if (user.role === 'SuperAdmin') {
      console.log('RolesGuard - User is SuperAdmin, allowing access');
      return true;
    }

    return hasRole;
  }
}
