import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AdminSessionController } from '../admin-session.controller';
import { SessionService } from '../session.service';
import { SessionSchedulerService } from '../session-scheduler.service';
import { Session, SessionStatus } from '../entities/session.entity';
import { TeacherAbsenceDto } from '../dto/teacher-absence.dto';

// Mock data
const mockSessions: Partial<Session>[] = [
  {
    id: '1',
    date: new Date('2025-05-20'),
    timeSlot: '10:00 => 11:00',
    status: SessionStatus.ONGOING,
    teacherId: 'teacher1',
  },
  {
    id: '2',
    date: new Date('2025-05-20'),
    timeSlot: '11:00 => 12:00',
    status: null,
    teacherId: 'teacher1',
  },
];

const mockPaginatedSessions = {
  items: mockSessions as Session[],
  meta: {
    totalItems: 2,
    itemsPerPage: 10,
    totalPages: 1,
    currentPage: 0,
  },
};

const mockSessionStatistics = {
  total: 2,
  byStatus: {
    null: 1,
    ongoing: 1,
    reported: 0,
    not_reported: 0,
    canceled: 0,
  },
  byTeacher: [
    {
      teacherId: 'teacher1',
      teacherName: 'John Doe',
      total: 2,
      reported: 0,
      notReported: 0,
      canceled: 0,
      reportingRate: 0,
    },
  ],
};

const mockUser = {
  id: 'admin1',
  role: 'admin',
};

describe('AdminSessionController', () => {
  let controller: AdminSessionController;
  let sessionService: SessionService;
  let sessionSchedulerService: SessionSchedulerService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AdminSessionController],
      providers: [
        {
          provide: SessionService,
          useValue: {
            findAllWithPagination: jest.fn(),
            findByTeacherAndDate: jest.fn(),
            markTeacherAbsent: jest.fn(),
            getSessionStatistics: jest.fn(),
          },
        },
        {
          provide: SessionSchedulerService,
          useValue: {
            processBatchedSessionUpdates: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AdminSessionController>(AdminSessionController);
    sessionService = module.get<SessionService>(SessionService);
    sessionSchedulerService = module.get<SessionSchedulerService>(
      SessionSchedulerService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated sessions', async () => {
      // Mock the service
      jest
        .spyOn(sessionService, 'findAllWithPagination')
        .mockResolvedValue(mockPaginatedSessions);

      const result = await controller.findAll(
        0,
        10,
        undefined,
        undefined,
        undefined,
        { user: mockUser },
      );

      expect(result).toEqual(mockPaginatedSessions);
      expect(sessionService.findAllWithPagination).toHaveBeenCalledWith(
        0,
        10,
        undefined,
        undefined,
        undefined,
      );
    });

    it('should handle filtering by status, teacherId, and date', async () => {
      // Mock the service
      jest
        .spyOn(sessionService, 'findAllWithPagination')
        .mockResolvedValue(mockPaginatedSessions);

      const date = '2025-05-20';
      const result = await controller.findAll(
        0,
        10,
        SessionStatus.ONGOING,
        'teacher1',
        date,
        { user: mockUser },
      );

      expect(result).toEqual(mockPaginatedSessions);
      expect(sessionService.findAllWithPagination).toHaveBeenCalledWith(
        0,
        10,
        SessionStatus.ONGOING,
        'teacher1',
        new Date(date),
      );
    });

    it('should throw UnauthorizedException if user is not authenticated', async () => {
      await expect(
        controller.findAll(0, 10, undefined, undefined, undefined, {}),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException for invalid date format', async () => {
      await expect(
        controller.findAll(0, 10, undefined, undefined, 'invalid-date', {
          user: mockUser,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('markTeacherAbsentForDate', () => {
    it('should mark a teacher as absent for a date', async () => {
      // Mock the service
      jest
        .spyOn(sessionService, 'findByTeacherAndDate')
        .mockResolvedValue(mockSessions as Session[]);
      jest
        .spyOn(sessionService, 'markTeacherAbsent')
        .mockResolvedValue(mockSessions[0] as Session);

      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        date: new Date('2025-05-20'),
      };

      const result = await controller.markTeacherAbsentForDate(
        'teacher1',
        dto,
        { user: mockUser },
      );

      expect(result).toEqual({
        canceled: 2,
        message: 'Successfully canceled 2 sessions for teacher on 2025-05-20',
      });
      expect(sessionService.findByTeacherAndDate).toHaveBeenCalledWith(
        'teacher1',
        dto.date,
      );
      expect(sessionService.markTeacherAbsent).toHaveBeenCalledWith(
        mockSessions[0].id,
        {
          ...dto,
          updatedBy: mockUser.id,
          cancelAllDaySessions: true,
        },
      );
    });

    it('should throw UnauthorizedException if user is not authenticated', async () => {
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        date: new Date('2025-05-20'),
      };

      await expect(
        controller.markTeacherAbsentForDate('teacher1', dto, {}),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException if date is not provided', async () => {
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
      };

      await expect(
        controller.markTeacherAbsentForDate('teacher1', dto, {
          user: mockUser,
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle no sessions found for the teacher on the date', async () => {
      // Mock the service to return no sessions
      jest.spyOn(sessionService, 'findByTeacherAndDate').mockResolvedValue([]);

      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        date: new Date('2025-05-20'),
      };

      const result = await controller.markTeacherAbsentForDate(
        'teacher1',
        dto,
        { user: mockUser },
      );

      expect(result).toEqual({
        canceled: 0,
        message: 'No sessions found for this teacher on the specified date',
      });
      expect(sessionService.markTeacherAbsent).not.toHaveBeenCalled();
    });
  });

  describe('updateSessionStatuses', () => {
    it('should trigger session status updates', async () => {
      // Mock the service
      jest
        .spyOn(sessionSchedulerService, 'processBatchedSessionUpdates')
        .mockResolvedValue({
          processed: 10,
          updated: 5,
        });

      const result = await controller.updateSessionStatuses({ user: mockUser });

      expect(result).toEqual({
        processed: 10,
        updated: 5,
      });
      expect(
        sessionSchedulerService.processBatchedSessionUpdates,
      ).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if user is not authenticated', async () => {
      await expect(controller.updateSessionStatuses({})).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should handle errors from the scheduler service', async () => {
      // Mock the service to throw an error
      jest
        .spyOn(sessionSchedulerService, 'processBatchedSessionUpdates')
        .mockRejectedValue(new Error('Scheduler error'));

      await expect(
        controller.updateSessionStatuses({ user: mockUser }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSessionStatistics', () => {
    it('should return session statistics', async () => {
      // Mock the service
      jest
        .spyOn(sessionService, 'getSessionStatistics')
        .mockResolvedValue(mockSessionStatistics);

      const result = await controller.getSessionStatistics(
        undefined,
        undefined,
        { user: mockUser },
      );

      expect(result).toEqual(mockSessionStatistics);
      expect(sessionService.getSessionStatistics).toHaveBeenCalledWith(
        undefined,
        undefined,
      );
    });

    it('should handle date range filtering', async () => {
      // Mock the service
      jest
        .spyOn(sessionService, 'getSessionStatistics')
        .mockResolvedValue(mockSessionStatistics);

      const startDate = '2025-05-01';
      const endDate = '2025-05-31';

      const result = await controller.getSessionStatistics(startDate, endDate, {
        user: mockUser,
      });

      expect(result).toEqual(mockSessionStatistics);
      expect(sessionService.getSessionStatistics).toHaveBeenCalledWith(
        new Date(startDate),
        new Date(endDate),
      );
    });

    it('should throw UnauthorizedException if user is not authenticated', async () => {
      await expect(
        controller.getSessionStatistics(undefined, undefined, {}),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('should throw BadRequestException for invalid date format', async () => {
      await expect(
        controller.getSessionStatistics('invalid-date', undefined, {
          user: mockUser,
        }),
      ).rejects.toThrow(BadRequestException);

      await expect(
        controller.getSessionStatistics(undefined, 'invalid-date', {
          user: mockUser,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
