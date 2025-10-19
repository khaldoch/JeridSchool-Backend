import {
  WebSocketGateway,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '../../auth/enums/role.enum';

@WebSocketGateway({
  namespace: 'dashboard',
  cors: {
    origin: '*',
  },
})
export class DashboardGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(DashboardGateway.name);
  private userSockets: Map<string, string[]> = new Map();

  @WebSocketServer()
  server: Server;

  constructor(private readonly jwtService: JwtService) {}

  afterInit() {
    this.logger.log('Dashboard WebSocket Gateway initialized');
  }

  handleConnection(client: Socket) {
    try {
      // Extract token from auth
      const token = client.handshake.auth.token;
      const userData = client.handshake.auth.userData || {};

      if (!token) {
        this.logger.warn(`Client connected without token: ${client.id}`);
        client.emit('error', {
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        });
        return;
      }

      // Extract user data from token or from provided userData
      let userId = userData.userId;
      let userRole = userData.role;
      let etablissementId = userData.etablissementId;

      // If not provided in userData, try to extract from token
      if (!userId || !userRole) {
        try {
          const decoded = this.jwtService.verify(token);
          userId = decoded.sub || decoded.id;
          userRole = decoded.role;
          etablissementId = decoded.etablissementId;
        } catch (error) {
          this.logger.warn(`Invalid token for client: ${client.id}`);
          client.emit('error', {
            message: 'Invalid authentication token',
            code: 'INVALID_TOKEN',
          });
          client.disconnect();
          return;
        }
      }

      if (!userId) {
        this.logger.warn(
          `Client connected with token but no user ID could be extracted: ${client.id}`,
        );
        client.emit('error', {
          message: 'Invalid user data',
          code: 'INVALID_USER_DATA',
        });
        return;
      }

      // Store user data in socket for later use
      client.data = {
        user: {
          id: userId,
          role: userRole,
          etablissementId: etablissementId,
        },
      };

      // Add to user sockets map
      const existingSockets = this.userSockets.get(userId) || [];
      this.userSockets.set(userId, [...existingSockets, client.id]);

      // Join user's personal room
      const userRoom = `user-${userId}`;
      client.join(userRoom);

      // Join role-based room
      if (userRole) {
        const roleRoom = `role-${userRole}`;
        client.join(roleRoom);
      }

      // Join establishment-specific room if etablissementId is available
      if (etablissementId) {
        const etablissementRoom = `etablissement-${etablissementId}`;
        client.join(etablissementRoom);
        this.logger.debug(
          `User ${userId} joined establishment room: ${etablissementRoom}`,
        );
      } else {
        this.logger.warn(
          `User ${userId} has no establishment ID, won't receive establishment-specific updates`,
        );
      }

      // If user is an admin or super admin, join the admin room
      if (userRole === Role.ADMIN || userRole === Role.SUPER_ADMIN) {
        client.join('admin-updates');
      }

      // Log connection
      this.logger.debug(
        `Dashboard client connected: ${client.id}, User: ${userId}, Role: ${userRole || 'unknown'}, Establishment: ${etablissementId || 'none'}`,
      );

      // Send initial dashboard data
      this.sendInitialDashboardData(client);
    } catch (error) {
      this.logger.error(`Error handling connection: ${error.message}`);
      client.emit('error', {
        message: 'Connection error',
        error: error.message,
      });
    }
  }

  handleDisconnect(client: Socket) {
    try {
      const userData = client.data?.user;
      if (userData && userData.id) {
        // Remove from user sockets map
        const existingSockets = this.userSockets.get(userData.id) || [];
        const updatedSockets = existingSockets.filter((id) => id !== client.id);

        if (updatedSockets.length > 0) {
          this.userSockets.set(userData.id, updatedSockets);
        } else {
          this.userSockets.delete(userData.id);
        }

        this.logger.debug(
          `Dashboard client disconnected: ${client.id}, User: ${userData.id}`,
        );
      } else {
        this.logger.debug(
          `Unknown dashboard client disconnected: ${client.id}`,
        );
      }
    } catch (error) {
      this.logger.error(`Error handling disconnection: ${error.message}`);
    }
  }

  @SubscribeMessage('subscribeToDashboard')
  handleSubscribeToDashboard(@ConnectedSocket() client: Socket) {
    try {
      const userData = client.data?.user;
      if (!userData || !userData.id) {
        throw new Error('User not authenticated');
      }

      this.logger.debug(`User ${userData.id} subscribed to dashboard updates`);

      // Send current dashboard data
      this.sendInitialDashboardData(client);

      return { status: 'success', message: 'Subscribed to dashboard updates' };
    } catch (error) {
      this.logger.error(`Error subscribing to dashboard: ${error.message}`);
      client.emit('error', { message: error.message });
      return { status: 'error', message: error.message };
    }
  }

  private async sendInitialDashboardData(client: Socket) {
    try {
      const userData = client.data?.user;
      if (!userData || !userData.id) {
        return;
      }

      // For now, just send a basic welcome message
      client.emit('dashboardData', {
        message: 'Connected to real-time dashboard',
        userId: userData.id,
        role: userData.role,
      });

      this.logger.debug(`Sent initial data to user ${userData.id}`);
    } catch (error) {
      this.logger.error(
        `Error sending initial dashboard data: ${error.message}`,
      );
      client.emit('error', { message: 'Failed to load dashboard data' });
    }
  }

  /**
   * Broadcast dashboard stats update to all connected clients with appropriate roles
   */
  broadcastStatsUpdate(stats: any, etablissementId?: string) {
    try {
      if (etablissementId) {
        // Broadcast to users of this establishment only
        this.server
          .to(`etablissement-${etablissementId}`)
          .emit('statsUpdate', stats);
      } else {
        // Broadcast to all super admins
        this.server.to(`role-${Role.SUPER_ADMIN}`).emit('statsUpdate', stats);
      }
      this.logger.debug(
        `Broadcasted stats update${etablissementId ? ' for establishment ' + etablissementId : ''}`,
      );
    } catch (error) {
      this.logger.error(`Error broadcasting stats update: ${error.message}`);
    }
  }

  /**
   * Broadcast activity update to all connected clients with appropriate roles
   */
  broadcastActivityUpdate(activity: any, etablissementId?: string) {
    try {
      if (etablissementId) {
        // Broadcast to users of this establishment only
        this.server
          .to(`etablissement-${etablissementId}`)
          .emit('activityUpdate', activity);
      } else {
        // Broadcast to all super admins
        this.server
          .to(`role-${Role.SUPER_ADMIN}`)
          .emit('activityUpdate', activity);
      }
      this.logger.debug(
        `Broadcasted activity update${etablissementId ? ' for establishment ' + etablissementId : ''}`,
      );
    } catch (error) {
      this.logger.error(`Error broadcasting activity update: ${error.message}`);
    }
  }

  /**
   * Broadcast system health update to admins and super admins
   */
  broadcastSystemHealthUpdate(healthData: any) {
    try {
      this.server.to('admin-updates').emit('systemHealthUpdate', healthData);
      this.logger.debug('Broadcasted system health update');
    } catch (error) {
      this.logger.error(
        `Error broadcasting system health update: ${error.message}`,
      );
    }
  }

  /**
   * Broadcast session status update to all connected clients
   * @param statusUpdate The session status update data
   */
  broadcastSessionStatusUpdate(statusUpdate: any) {
    try {
      // Broadcast to all connected clients
      this.server.emit('sessionStatusUpdate', statusUpdate);

      // Also broadcast to specific teacher if available
      if (statusUpdate.sessionData?.teacherId) {
        this.server
          .to(`teacher-${statusUpdate.sessionData.teacherId}`)
          .emit('sessionStatusUpdate', statusUpdate);
      }

      // Broadcast to admin users
      this.server.to('admin-updates').emit('sessionStatusUpdate', statusUpdate);

      this.logger.debug(
        `Broadcasted session status update for session ${statusUpdate.sessionId}`,
      );
    } catch (error) {
      this.logger.error(
        `Error broadcasting session status update: ${error.message}`,
      );
    }
  }

  /**
   * Broadcast multiple session status updates at once
   * @param statusUpdates Array of session status updates
   */
  broadcastBatchSessionStatusUpdates(statusUpdates: any[]) {
    try {
      // Broadcast batch update to all connected clients
      this.server.emit('batchSessionStatusUpdate', { updates: statusUpdates });

      // Broadcast to admin users
      this.server
        .to('admin-updates')
        .emit('batchSessionStatusUpdate', { updates: statusUpdates });

      this.logger.debug(
        `Broadcasted batch session status update for ${statusUpdates.length} sessions`,
      );
    } catch (error) {
      this.logger.error(
        `Error broadcasting batch session status update: ${error.message}`,
      );
    }
  }
}
