import { Test, TestingModule } from '@nestjs/testing';
import { DashboardService } from '../dashboard.service';
import { DashboardCacheService } from '../dashboard.cache.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ActivityLog } from '../entities/activity-log.entity';
import { StudentService } from '../../user-managment/student/student.service';
import { TeacherService } from '../../user-managment/teacher/teacher.service';
import { AdminService } from '../../user-managment/admin/admin.service';
import { ParentService } from '../../user-managment/parent/parent.service';
import { ClassService } from '../../academic/class/class.service';
import { SubjectService } from '../../academic/subject/subject.service';
import { GradeService } from '../../academic/grade/grade.service';
import { ClassroomService } from '../../academic/classroom/classroom.service';
import { AttendanceService } from '../../attendance/attendance.service';
import { EtablissementService } from '../../etablissement/etablissement.service';
import { Role } from '../../../auth/enums/role.enum';

describe('DashboardService', () => {
  let service: DashboardService;
  let studentService: StudentService;
  let teacherService: TeacherService;
  let adminService: AdminService;

  const mockRepository = {
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockCacheService = {
    getStats: jest.fn(),
    setStats: jest.fn(),
    getHealth: jest.fn(),
    setHealth: jest.fn(),
    invalidateStats: jest.fn(),
    invalidateAll: jest.fn(),
  };

  const mockStudentService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
  };

  const mockTeacherService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
  };

  const mockAdminService = {
    findAll: jest.fn(),
  };

  const mockParentService = {
    findAll: jest.fn(),
  };

  const mockClassService = {
    findAll: jest.fn(),
  };

  const mockSubjectService = {
    findAll: jest.fn(),
  };

  const mockGradeService = {
    findAll: jest.fn(),
  };

  const mockClassroomService = {
    findAll: jest.fn(),
  };

  const mockAttendanceService = {
    findAll: jest.fn(),
  };

  const mockEtablissementService = {
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DashboardService,
        {
          provide: getRepositoryToken(ActivityLog),
          useValue: mockRepository,
        },
        {
          provide: DashboardCacheService,
          useValue: mockCacheService,
        },
        {
          provide: StudentService,
          useValue: mockStudentService,
        },
        {
          provide: TeacherService,
          useValue: mockTeacherService,
        },
        {
          provide: AdminService,
          useValue: mockAdminService,
        },
        {
          provide: ParentService,
          useValue: mockParentService,
        },
        {
          provide: ClassService,
          useValue: mockClassService,
        },
        {
          provide: SubjectService,
          useValue: mockSubjectService,
        },
        {
          provide: GradeService,
          useValue: mockGradeService,
        },
        {
          provide: ClassroomService,
          useValue: mockClassroomService,
        },
        {
          provide: AttendanceService,
          useValue: mockAttendanceService,
        },
        {
          provide: EtablissementService,
          useValue: mockEtablissementService,
        },
      ],
    }).compile();

    service = module.get<DashboardService>(DashboardService);
    studentService = module.get<StudentService>(StudentService);
    teacherService = module.get<TeacherService>(TeacherService);
    adminService = module.get<AdminService>(AdminService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getStats', () => {
    it('should return empty stats when no etablissementId is provided', async () => {
      const result = await service.getStats('user-id', Role.ADMIN);

      expect(result).toEqual({
        students: { total: 0, active: 0, inactive: 0, recentlyAdded: 0 },
        teachers: { total: 0, active: 0, inactive: 0 },
        parents: { total: 0, active: 0, inactive: 0 },
        classes: { total: 0 },
        subjects: { total: 0 },
        classrooms: { total: 0 },
        grades: { total: 0 },
        admins: { total: 0, active: 0, inactive: 0 },
        attendance: { rate: 0 },
      });
    });

    it('should call getSchoolStats when etablissementId is provided for ADMIN', async () => {
      const mockStats = {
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

      mockStudentService.findAll.mockResolvedValue([
        { isActive: true, createdAt: new Date() },
        { isActive: true, createdAt: new Date() },
        {
          isActive: true,
          createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        },
        { isActive: false, createdAt: new Date() },
        { isActive: false, createdAt: new Date() },
      ]);

      mockTeacherService.findAll.mockResolvedValue([
        { isActive: true },
        { isActive: true },
      ]);

      mockAdminService.findAll.mockResolvedValue([{ isActive: true }]);

      mockParentService.findAll.mockResolvedValue([
        { isActive: true },
        { isActive: true },
        { isActive: true },
      ]);

      mockClassService.findAll.mockResolvedValue([
        { grade: { etablissementId: 'etab-id' } },
        { grade: { etablissementId: 'etab-id' } },
      ]);

      mockSubjectService.findAll.mockResolvedValue([{}, {}, {}, {}]);
      mockClassroomService.findAll.mockResolvedValue([{}, {}]);
      mockGradeService.findAll.mockResolvedValue([{}, {}, {}]);

      const result = await service.getStats('user-id', Role.ADMIN, 'etab-id');

      expect(mockStudentService.findAll).toHaveBeenCalledWith('etab-id');
      expect(mockTeacherService.findAll).toHaveBeenCalledWith('etab-id');
      expect(mockAdminService.findAll).toHaveBeenCalledWith('etab-id');
      expect(result.students.total).toBe(5);
      expect(result.teachers.total).toBe(2);
      expect(result.admins.total).toBe(1);
    });
  });

  describe('getSystemHealth', () => {
    it('should return empty health data when no etablissementId is provided', async () => {
      const result = await service.getSystemHealth('user-id', Role.ADMIN);

      expect(result).toEqual({
        storage: { used: 0, total: 0, unit: 'GB' },
        records: { total: 0, students: 0, teachers: 0, parents: 0, other: 0 },
        backups: {
          last: expect.any(Date),
          next: expect.any(Date),
          status: 'pending',
        },
        performance: { responseTime: 0, unit: 'ms', status: 'pending' },
      });
    });
  });

  describe('getActivities', () => {
    it('should return empty activities when no etablissementId is provided', async () => {
      const result = await service.getActivities('user-id', Role.ADMIN);

      expect(result).toEqual([]);
    });
  });
});
