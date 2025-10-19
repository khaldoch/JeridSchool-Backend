import { Provider } from '@nestjs/common';
import { DashboardGateway } from './dashboard.gateway';
import { DashboardService } from './dashboard.service';

export const dashboardProviders: Provider[] = [
  {
    provide: 'DASHBOARD_GATEWAY_SERVICE_CONNECTOR',
    useFactory: (gateway: DashboardGateway, service: DashboardService) => {
      // Connect the gateway and service
      try {
        if (gateway && service) {
          service.setDashboardGateway(gateway);
          return { connected: true };
        }
        return { connected: false, reason: 'Gateway or service not available' };
      } catch (error) {
        console.error('Error connecting gateway to service:', error);
        return { connected: false, error: error.message };
      }
    },
    inject: [DashboardGateway, DashboardService],
  },
];
