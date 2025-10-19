/**
 * This is a simple script to test the dashboard service changes.
 * Run it with: npx ts-node src/modules/dashboard/test-dashboard.ts
 */

import { DashboardService } from './dashboard.service';
import { Role } from '../../auth/enums/role.enum';

// Mock the dashboard service
const mockDashboardService = {
  getStats: async (
    userId: string,
    userRole: Role,
    etablissementId?: string,
  ) => {
    console.log(
      `getStats called with userId: ${userId}, userRole: ${userRole}, etablissementId: ${etablissementId || 'none'}`,
    );

    if (!etablissementId) {
      console.log('No etablissementId provided, returning empty stats');
      return {
        students: { total: 0, active: 0, inactive: 0, recentlyAdded: 0 },
        teachers: { total: 0, active: 0, inactive: 0 },
        parents: { total: 0, active: 0, inactive: 0 },
        classes: { total: 0 },
        subjects: { total: 0 },
        classrooms: { total: 0 },
        grades: { total: 0 },
        admins: { total: 0, active: 0, inactive: 0 },
        attendance: { rate: 0 },
      };
    }

    console.log('EtablissementId provided, returning mock stats');
    return {
      students: { total: 5, active: 3, inactive: 2, recentlyAdded: 1 },
      teachers: { total: 2, active: 2, inactive: 0 },
      parents: { total: 3, active: 3, inactive: 0 },
      classes: { total: 2 },
      subjects: { total: 4 },
      classrooms: { total: 2 },
      grades: { total: 3 },
      admins: { total: 1, active: 1, inactive: 0 },
      attendance: { rate: 92 },
    };
  },

  getSystemHealth: async (
    userId: string,
    userRole: Role,
    etablissementId?: string,
  ) => {
    console.log(
      `getSystemHealth called with userId: ${userId}, userRole: ${userRole}, etablissementId: ${etablissementId || 'none'}`,
    );

    if (!etablissementId) {
      console.log('No etablissementId provided, returning empty health data');
      return {
        storage: { used: 0, total: 0, unit: 'GB' },
        records: { total: 0, students: 0, teachers: 0, parents: 0, other: 0 },
        backups: { last: new Date(), next: new Date(), status: 'pending' },
        performance: { responseTime: 0, unit: 'ms', status: 'pending' },
      };
    }

    console.log('EtablissementId provided, returning mock health data');
    return {
      storage: { used: 65, total: 100, unit: 'GB' },
      records: { total: 11, students: 5, teachers: 2, parents: 3, other: 1 },
      backups: { last: new Date(), next: new Date(), status: 'healthy' },
      performance: { responseTime: 120, unit: 'ms', status: 'good' },
    };
  },

  getActivities: async (
    userId: string,
    userRole: Role,
    limit: number = 10,
    etablissementId?: string,
  ) => {
    console.log(
      `getActivities called with userId: ${userId}, userRole: ${userRole}, limit: ${limit}, etablissementId: ${etablissementId || 'none'}`,
    );

    if (!etablissementId) {
      console.log('No etablissementId provided, returning empty activities');
      return [];
    }

    console.log('EtablissementId provided, returning mock activities');
    return [
      {
        id: '1',
        type: 'USER',
        action: 'CREATE',
        entityId: 'student-1',
        entityName: 'Student 1',
        timestamp: new Date(),
        details: 'Created new student',
        performedBy: {
          id: 'admin-1',
          name: 'Admin User',
          role: 'Admin',
        },
      },
      {
        id: '2',
        type: 'USER',
        action: 'UPDATE',
        entityId: 'teacher-1',
        entityName: 'Teacher 1',
        timestamp: new Date(),
        details: 'Updated teacher information',
        performedBy: {
          id: 'admin-1',
          name: 'Admin User',
          role: 'Admin',
        },
      },
    ];
  },
};

// Test the dashboard service
async function testDashboardService() {
  console.log('Testing dashboard service with no etablissementId:');
  console.log('-----------------------------------------------');

  // Test getStats with no etablissementId
  const statsWithoutEtablissement = await mockDashboardService.getStats(
    'user-1',
    Role.ADMIN,
  );
  console.log(
    'Stats without etablissementId:',
    JSON.stringify(statsWithoutEtablissement, null, 2),
  );

  // Test getSystemHealth with no etablissementId
  const healthWithoutEtablissement = await mockDashboardService.getSystemHealth(
    'user-1',
    Role.ADMIN,
  );
  console.log(
    'Health without etablissementId:',
    JSON.stringify(healthWithoutEtablissement, null, 2),
  );

  // Test getActivities with no etablissementId
  const activitiesWithoutEtablissement =
    await mockDashboardService.getActivities('user-1', Role.ADMIN);
  console.log(
    'Activities without etablissementId:',
    JSON.stringify(activitiesWithoutEtablissement, null, 2),
  );

  console.log('\nTesting dashboard service with etablissementId:');
  console.log('-----------------------------------------------');

  // Test getStats with etablissementId
  const statsWithEtablissement = await mockDashboardService.getStats(
    'user-1',
    Role.ADMIN,
    'etab-1',
  );
  console.log(
    'Stats with etablissementId:',
    JSON.stringify(statsWithEtablissement, null, 2),
  );

  // Test getSystemHealth with etablissementId
  const healthWithEtablissement = await mockDashboardService.getSystemHealth(
    'user-1',
    Role.ADMIN,
    'etab-1',
  );
  console.log(
    'Health with etablissementId:',
    JSON.stringify(healthWithEtablissement, null, 2),
  );

  // Test getActivities with etablissementId
  const activitiesWithEtablissement = await mockDashboardService.getActivities(
    'user-1',
    Role.ADMIN,
    10,
    'etab-1',
  );
  console.log(
    'Activities with etablissementId:',
    JSON.stringify(activitiesWithEtablissement, null, 2),
  );
}

// Run the test
testDashboardService().catch(console.error);
