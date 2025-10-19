import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SessionStatusService } from '../session-status.service';
import { Session, SessionStatus } from '../entities/session.entity';
import { Attendance } from '../../attendance/entities/attendance.entity';

// Mock data
const mockSession: Partial<Session> = {
  id: '123',
  date: new Date('2025-05-20'),
  timeSlot: '10:00 => 11:00',
  status: null,
};

const mockAttendanceRecords: Partial<Attendance>[] = [
  { id: '1', sessionId: '123', status: 'present' as any },
];

describe('SessionStatusService', () => {
  let service: SessionStatusService;
  let sessionRepository: Repository<Session>;
  let attendanceRepository: Repository<Attendance>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionStatusService,
        {
          provide: getRepositoryToken(Session),
          useValue: {
            findOne: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Attendance),
          useValue: {
            find: jest.fn(),
            count: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<SessionStatusService>(SessionStatusService);
    sessionRepository = module.get<Repository<Session>>(
      getRepositoryToken(Session),
    );
    attendanceRepository = module.get<Repository<Attendance>>(
      getRepositoryToken(Attendance),
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('parseTimeSlot', () => {
    it('should correctly parse a time slot in format "HH:MM => HH:MM"', () => {
      const date = new Date('2025-05-20');
      const timeSlot = '10:00 => 11:00';

      const result = service.parseTimeSlot(timeSlot, date);

      // Create expected start and end times
      const expectedStart = new Date('2025-05-20T10:00:00');
      const expectedEnd = new Date('2025-05-20T11:00:00');

      expect(result.startTime).toEqual(expectedStart);
      expect(result.endTime).toEqual(expectedEnd);
    });

    it('should correctly parse a time slot in format "HH => HH"', () => {
      const date = new Date('2025-05-20');
      const timeSlot = '10 => 11';

      const result = service.parseTimeSlot(timeSlot, date);

      // Create expected start and end times
      const expectedStart = new Date('2025-05-20T10:00:00');
      const expectedEnd = new Date('2025-05-20T11:00:00');

      expect(result.startTime).toEqual(expectedStart);
      expect(result.endTime).toEqual(expectedEnd);
    });

    it('should handle invalid time slot format gracefully', () => {
      const date = new Date('2025-05-20');
      const timeSlot = 'invalid format';

      // Should not throw an error
      expect(() => service.parseTimeSlot(timeSlot, date)).not.toThrow();

      // Should return a default time range
      const result = service.parseTimeSlot(timeSlot, date);
      expect(result.startTime).toBeInstanceOf(Date);
      expect(result.endTime).toBeInstanceOf(Date);
    });
  });

  describe('determineSessionStatus', () => {
    it('should return ONGOING for a current session', async () => {
      // Mock the current time to be during the session
      jest
        .spyOn(global.Date, 'now')
        .mockImplementation(() => new Date('2025-05-20T10:30:00').getTime());

      // Mock the session
      const session = { ...mockSession };

      // Mock the attendance repository to return no records
      jest.spyOn(attendanceRepository, 'count').mockResolvedValue(0);

      const result = await service.determineSessionStatus(session as Session);

      expect(result).toBe(SessionStatus.ONGOING);

      // Restore the original Date.now
      jest.spyOn(global.Date, 'now').mockRestore();
    });

    it('should return NOT_REPORTED for a past session with no attendance records', async () => {
      // Mock the current time to be after the session
      jest
        .spyOn(global.Date, 'now')
        .mockImplementation(() => new Date('2025-05-20T12:00:00').getTime());

      // Mock the session
      const session = { ...mockSession };

      // Mock the attendance repository to return no records
      jest.spyOn(attendanceRepository, 'count').mockResolvedValue(0);

      const result = await service.determineSessionStatus(session as Session);

      expect(result).toBe(SessionStatus.NOT_REPORTED);

      // Restore the original Date.now
      jest.spyOn(global.Date, 'now').mockRestore();
    });

    it('should return REPORTED for a session with attendance records', async () => {
      // Mock the session
      const session = { ...mockSession };

      // Mock the attendance repository to return records
      jest.spyOn(attendanceRepository, 'count').mockResolvedValue(1);

      const result = await service.determineSessionStatus(session as Session);

      expect(result).toBe(SessionStatus.REPORTED);
    });

    it('should not change CANCELED status', async () => {
      // Mock the session with CANCELED status
      const session = { ...mockSession, status: SessionStatus.CANCELED };

      const result = await service.determineSessionStatus(session as Session);

      expect(result).toBe(SessionStatus.CANCELED);

      // Verify that the attendance repository was not called
      expect(attendanceRepository.count).not.toHaveBeenCalled();
    });

    it('should handle future sessions correctly', async () => {
      // Mock the current time to be before the session
      jest
        .spyOn(global.Date, 'now')
        .mockImplementation(() => new Date('2025-05-20T09:00:00').getTime());

      // Mock the session
      const session = { ...mockSession };

      const result = await service.determineSessionStatus(session as Session);

      // Future sessions should remain null
      expect(result).toBeNull();

      // Restore the original Date.now
      jest.spyOn(global.Date, 'now').mockRestore();
    });
  });

  describe('updateSessionStatus', () => {
    it('should update the session status and save it', async () => {
      // Mock the session
      const session = { ...mockSession, id: '123' } as Session;

      // Mock the session repository
      jest.spyOn(sessionRepository, 'findOne').mockResolvedValue(session);
      jest
        .spyOn(sessionRepository, 'save')
        .mockResolvedValue({ ...session, status: SessionStatus.ONGOING });

      // Mock determineSessionStatus to return ONGOING
      jest
        .spyOn(service, 'determineSessionStatus')
        .mockResolvedValue(SessionStatus.ONGOING);

      const result = await service.updateSessionStatus('123');

      expect(result).toEqual({ ...session, status: SessionStatus.ONGOING });
      expect(sessionRepository.findOne).toHaveBeenCalledWith({
        where: { id: '123' },
      });
      expect(service.determineSessionStatus).toHaveBeenCalledWith(session);
      expect(sessionRepository.save).toHaveBeenCalledWith({
        ...session,
        status: SessionStatus.ONGOING,
      });
    });

    it('should not update the session if the status has not changed', async () => {
      // Mock the session with ONGOING status
      const session = {
        ...mockSession,
        status: SessionStatus.ONGOING,
      } as Session;

      // Mock the session repository
      jest.spyOn(sessionRepository, 'findOne').mockResolvedValue(session);

      // Mock determineSessionStatus to return the same status
      jest
        .spyOn(service, 'determineSessionStatus')
        .mockResolvedValue(SessionStatus.ONGOING);

      const result = await service.updateSessionStatus('123');

      expect(result).toEqual(session);
      expect(sessionRepository.save).not.toHaveBeenCalled();
    });

    it('should handle session not found', async () => {
      // Mock the session repository to return null
      jest.spyOn(sessionRepository, 'findOne').mockResolvedValue(null);

      await expect(service.updateSessionStatus('123')).rejects.toThrow(
        'Session not found',
      );
    });
  });
});
