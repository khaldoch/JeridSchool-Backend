import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { SessionService } from '../session.service';
import { Session, SessionStatus } from '../entities/session.entity';
import { TimetableService } from '../timetable.service';
import { TeacherAbsenceDto } from '../dto/teacher-absence.dto';

// Mock data
const mockSession: Partial<Session> = {
  id: '123',
  date: new Date('2025-05-20'),
  timeSlot: '10:00 => 11:00',
  status: SessionStatus.ONGOING,
  teacherId: 'teacher1',
  updatedBy: null,
  notes: null,
};

const mockTeacherSessions: Partial<Session>[] = [
  {
    id: '123',
    date: new Date('2025-05-20'),
    timeSlot: '10:00 => 11:00',
    status: SessionStatus.ONGOING,
    teacherId: 'teacher1',
  },
  {
    id: '456',
    date: new Date('2025-05-20'),
    timeSlot: '11:00 => 12:00',
    status: null,
    teacherId: 'teacher1',
  },
  {
    id: '789',
    date: new Date('2025-05-20'),
    timeSlot: '13:00 => 14:00',
    status: SessionStatus.CANCELED,
    teacherId: 'teacher1',
  },
];

describe('SessionService - Teacher Absence', () => {
  let service: SessionService;
  let sessionRepository: Repository<Session>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionService,
        {
          provide: getRepositoryToken(Session),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: TimetableService,
          useValue: {
            findOne: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SessionService>(SessionService);
    sessionRepository = module.get<Repository<Session>>(
      getRepositoryToken(Session),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('markTeacherAbsent', () => {
    it('should mark a teacher as absent for a session', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'findOne')
        .mockResolvedValue(mockSession as Session);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
      } as Session);

      // Create the DTO
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        cancelAllDaySessions: false,
      };

      const result = await service.markTeacherAbsent('123', dto);

      expect(result).toEqual({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
      });
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '123' },
      });
      expect(sessionRepository.save).toHaveBeenCalledWith({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
      });
    });

    it('should set a default reason if none is provided', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'findOne')
        .mockResolvedValue(mockSession as Session);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Teacher absent',
      } as Session);

      // Create the DTO with no reason
      const dto: TeacherAbsenceDto = {
        cancelAllDaySessions: false,
      };

      const result = await service.markTeacherAbsent('123', dto);

      expect(result.notes).toBe('Teacher absent');
    });

    it('should set the updatedBy field if provided', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'findOne')
        .mockResolvedValue(mockSession as Session);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
        updatedBy: 'admin1',
      } as Session);

      // Create the DTO with updatedBy
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        cancelAllDaySessions: false,
        updatedBy: 'admin1',
      };

      const result = await service.markTeacherAbsent('123', dto);

      expect(result.updatedBy).toBe('admin1');
    });

    it('should cancel all sessions for the day if requested', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'findOne')
        .mockResolvedValue(mockSession as Session);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
      } as Session);

      // Mock the find method for cancelAllSessionsForTeacherOnDate
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockTeacherSessions as Session[]);

      // Create the DTO with cancelAllDaySessions
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        cancelAllDaySessions: true,
      };

      // Mock the cancelAllSessionsForTeacherOnDate method
      jest
        .spyOn(service, 'cancelAllSessionsForTeacherOnDate')
        .mockResolvedValue();

      await service.markTeacherAbsent('123', dto);

      expect(service.cancelAllSessionsForTeacherOnDate).toHaveBeenCalledWith(
        mockSession.teacherId,
        mockSession.date,
        dto.reason,
        dto.updatedBy,
      );
    });

    it('should use the provided date for canceling all sessions if available', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'findOne')
        .mockResolvedValue(mockSession as Session);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue({
        ...mockSession,
        status: SessionStatus.CANCELED,
        notes: 'Sick leave',
      } as Session);

      // Create the DTO with cancelAllDaySessions and a specific date
      const specificDate = new Date('2025-05-21');
      const dto: TeacherAbsenceDto = {
        reason: 'Sick leave',
        cancelAllDaySessions: true,
        date: specificDate,
      };

      // Mock the cancelAllSessionsForTeacherOnDate method
      jest
        .spyOn(service, 'cancelAllSessionsForTeacherOnDate')
        .mockResolvedValue();

      await service.markTeacherAbsent('123', dto);

      expect(service.cancelAllSessionsForTeacherOnDate).toHaveBeenCalledWith(
        mockSession.teacherId,
        specificDate,
        dto.reason,
        dto.updatedBy,
      );
    });
  });

  describe('cancelAllSessionsForTeacherOnDate', () => {
    it('should cancel all non-canceled sessions for a teacher on a date', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockTeacherSessions as Session[]);
      jest.spyOn(sessionRepository, 'save').mockResolvedValue([
        {
          ...mockTeacherSessions[0],
          status: SessionStatus.CANCELED,
          notes: 'Sick leave',
        },
        {
          ...mockTeacherSessions[1],
          status: SessionStatus.CANCELED,
          notes: 'Sick leave',
        },
      ] as Session[]);

      await service.cancelAllSessionsForTeacherOnDate(
        'teacher1',
        new Date('2025-05-20'),
        'Sick leave',
      );

      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: expect.any(Object),
      });

      // Only the first two sessions should be updated (the third is already canceled)
      expect(sessionRepository.save).toHaveBeenCalledWith([
        {
          ...mockTeacherSessions[0],
          status: SessionStatus.CANCELED,
          notes: 'Sick leave',
        },
        {
          ...mockTeacherSessions[1],
          status: SessionStatus.CANCELED,
          notes: 'Sick leave',
        },
      ]);
    });

    it('should set the updatedBy field if provided', async () => {
      // Mock the session repository
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockTeacherSessions as Session[]);

      await service.cancelAllSessionsForTeacherOnDate(
        'teacher1',
        new Date('2025-05-20'),
        'Sick leave',
        'admin1',
      );

      // Check that the updatedBy field is set in the saved sessions
      const savedSessions = (sessionRepository.save as jest.Mock).mock
        .calls[0][0];
      expect(savedSessions[0].updatedBy).toBe('admin1');
      expect(savedSessions[1].updatedBy).toBe('admin1');
    });

    it('should handle no sessions to cancel', async () => {
      // Mock the session repository to return no sessions
      jest.spyOn(sessionRepository, 'find').mockResolvedValue([]);

      await service.cancelAllSessionsForTeacherOnDate(
        'teacher1',
        new Date('2025-05-20'),
        'Sick leave',
      );

      expect(sessionRepository.save).not.toHaveBeenCalled();
    });
  });
});
