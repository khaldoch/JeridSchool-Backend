import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/common';
import {
  Repository,
  Connection,
  Between,
  Equal,
  IsNull,
  Not,
  LessThan,
} from 'typeorm';
import { SessionSchedulerService } from '../session-scheduler.service';
import { SessionStatusService } from '../session-status.service';
import { SessionSchedulerConfig } from '../session-scheduler.config';
import { Session, SessionStatus } from '../entities/session.entity';

// Mock data
const mockSessions: Partial<Session>[] = [
  {
    id: '1',
    date: new Date('2025-05-20'),
    timeSlot: '10:00 => 11:00',
    status: null,
    teacherId: 'teacher1',
  },
  {
    id: '2',
    date: new Date('2025-05-20'),
    timeSlot: '11:00 => 12:00',
    status: SessionStatus.ONGOING,
    teacherId: 'teacher1',
  },
  {
    id: '3',
    date: new Date('2025-05-19'),
    timeSlot: '10:00 => 11:00',
    status: SessionStatus.REPORTED,
    teacherId: 'teacher2',
  },
];

// Mock cache manager
const mockCacheManager = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  store: {
    keys: jest.fn(),
  },
};

// Mock connection
const mockConnection = {
  transaction: jest.fn(),
};

// Mock config
const mockConfig = {
  updateIntervalMinutes: 5,
  batchSize: 10,
  maxConcurrentBatches: 3,
  enableCaching: true,
  cacheTTLMinutes: 10,
  logPerformanceMetrics: false,
  batchTimeoutSeconds: 30,
  maxRetries: 3,
  retryDelayMs: 100,
};

describe('SessionSchedulerService', () => {
  let service: SessionSchedulerService;
  let sessionRepository: Repository<Session>;
  let sessionStatusService: SessionStatusService;
  let connection: Connection;
  let cacheManager: any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionSchedulerService,
        {
          provide: getRepositoryToken(Session),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            count: jest.fn(),
          },
        },
        {
          provide: SessionStatusService,
          useValue: {
            determineSessionStatus: jest.fn(),
            parseTimeSlot: jest.fn(),
          },
        },
        {
          provide: Connection,
          useValue: mockConnection,
        },
        {
          provide: SessionSchedulerConfig,
          useValue: mockConfig,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<SessionSchedulerService>(SessionSchedulerService);
    sessionRepository = module.get<Repository<Session>>(
      getRepositoryToken(Session),
    );
    sessionStatusService =
      module.get<SessionStatusService>(SessionStatusService);
    connection = module.get<Connection>(Connection);
    cacheManager = module.get<any>(CACHE_MANAGER);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSessionsForStatusUpdate', () => {
    it('should retrieve sessions that need status updates', async () => {
      // Mock the repository to return sessions
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockSessions as Session[]);

      const result = await service.getSessionsForStatusUpdate();

      expect(result).toEqual(mockSessions as Session[]);
      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: expect.any(Array),
        take: mockConfig.batchSize,
        skip: 0,
        order: { date: 'ASC', timeSlot: 'ASC' },
      });
    });

    it('should use pagination correctly', async () => {
      // Mock the repository to return sessions
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockSessions as Session[]);

      await service.getSessionsForStatusUpdate(2);

      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: expect.any(Array),
        take: mockConfig.batchSize,
        skip: 2 * mockConfig.batchSize,
        order: { date: 'ASC', timeSlot: 'ASC' },
      });
    });
  });

  describe('getSessionsForDate', () => {
    it('should retrieve sessions for a specific date', async () => {
      // Mock the repository to return sessions
      jest
        .spyOn(sessionRepository, 'find')
        .mockResolvedValue(mockSessions as Session[]);

      const date = new Date('2025-05-20');
      const result = await service.getSessionsForDate(date);

      expect(result).toEqual(mockSessions as Session[]);
      expect(sessionRepository.find).toHaveBeenCalledWith({
        where: expect.any(Object),
        take: mockConfig.batchSize,
        skip: 0,
        order: { timeSlot: 'ASC' },
      });
    });
  });

  describe('processBatchedSessionUpdates', () => {
    it('should process sessions in batches', async () => {
      // Mock getSessionsForStatusUpdate to return sessions
      jest
        .spyOn(service, 'getSessionsForStatusUpdate')
        .mockResolvedValueOnce(mockSessions as Session[]);
      jest
        .spyOn(service, 'getSessionsForStatusUpdate')
        .mockResolvedValueOnce([]);

      // Mock processBatchWithRetry
      jest
        .spyOn(service as any, 'processBatchWithRetry')
        .mockResolvedValue({ updated: 2 });

      const result = await service.processBatchedSessionUpdates();

      expect(result).toEqual({ processed: 3, updated: 2 });
      expect(service.getSessionsForStatusUpdate).toHaveBeenCalledTimes(2);
      expect(service['processBatchWithRetry']).toHaveBeenCalledWith(
        mockSessions as Session[],
        mockConfig.maxRetries,
        mockConfig.retryDelayMs,
      );
    });
  });

  describe('getCachedSessionStatus', () => {
    it('should return cached status if available', async () => {
      // Mock the cache to return a status
      jest.spyOn(cacheManager, 'get').mockResolvedValue(SessionStatus.ONGOING);

      const session = mockSessions[0] as Session;
      const result = await service['getCachedSessionStatus'](session);

      expect(result).toBe(SessionStatus.ONGOING);
      expect(cacheManager.get).toHaveBeenCalledWith(
        expect.stringContaining(session.id),
      );
      expect(
        sessionStatusService.determineSessionStatus,
      ).not.toHaveBeenCalled();
    });

    it('should determine and cache status if not in cache', async () => {
      // Mock the cache to return undefined (not found)
      jest.spyOn(cacheManager, 'get').mockResolvedValue(undefined);

      // Mock determineSessionStatus
      jest
        .spyOn(sessionStatusService, 'determineSessionStatus')
        .mockResolvedValue(SessionStatus.ONGOING);

      const session = mockSessions[0] as Session;
      const result = await service['getCachedSessionStatus'](session);

      expect(result).toBe(SessionStatus.ONGOING);
      expect(cacheManager.get).toHaveBeenCalledWith(
        expect.stringContaining(session.id),
      );
      expect(sessionStatusService.determineSessionStatus).toHaveBeenCalledWith(
        session,
      );
      expect(cacheManager.set).toHaveBeenCalledWith(
        expect.stringContaining(session.id),
        SessionStatus.ONGOING,
        mockConfig.cacheTTLMinutes * 60,
      );
    });

    it('should bypass cache if caching is disabled', async () => {
      // Create a service instance with caching disabled
      const configWithCachingDisabled = { ...mockConfig, enableCaching: false };
      const moduleRef = await Test.createTestingModule({
        providers: [
          SessionSchedulerService,
          {
            provide: getRepositoryToken(Session),
            useValue: { find: jest.fn() },
          },
          {
            provide: SessionStatusService,
            useValue: { determineSessionStatus: jest.fn() },
          },
          {
            provide: Connection,
            useValue: mockConnection,
          },
          {
            provide: SessionSchedulerConfig,
            useValue: configWithCachingDisabled,
          },
          {
            provide: CACHE_MANAGER,
            useValue: mockCacheManager,
          },
        ],
      }).compile();

      const serviceWithCachingDisabled = moduleRef.get<SessionSchedulerService>(
        SessionSchedulerService,
      );
      const sessionStatusServiceWithCachingDisabled =
        moduleRef.get<SessionStatusService>(SessionStatusService);

      // Mock determineSessionStatus
      jest
        .spyOn(
          sessionStatusServiceWithCachingDisabled,
          'determineSessionStatus',
        )
        .mockResolvedValue(SessionStatus.ONGOING);

      const session = mockSessions[0] as Session;
      const result =
        await serviceWithCachingDisabled['getCachedSessionStatus'](session);

      expect(result).toBe(SessionStatus.ONGOING);
      expect(cacheManager.get).not.toHaveBeenCalled();
      expect(
        sessionStatusServiceWithCachingDisabled.determineSessionStatus,
      ).toHaveBeenCalledWith(session);
      expect(cacheManager.set).not.toHaveBeenCalled();
    });
  });

  describe('invalidateSessionCache', () => {
    it('should delete cache entries for a session', async () => {
      // Mock the cache store keys
      jest
        .spyOn(cacheManager.store, 'keys')
        .mockResolvedValue([
          'session_status_123_2025-05-20',
          'session_status_456_2025-05-20',
        ]);

      await service.invalidateSessionCache('123');

      expect(cacheManager.store.keys).toHaveBeenCalled();
      expect(cacheManager.del).toHaveBeenCalledWith(
        'session_status_123_2025-05-20',
      );
      expect(cacheManager.del).not.toHaveBeenCalledWith(
        'session_status_456_2025-05-20',
      );
    });

    it('should do nothing if caching is disabled', async () => {
      // Create a service instance with caching disabled
      const configWithCachingDisabled = { ...mockConfig, enableCaching: false };
      const moduleRef = await Test.createTestingModule({
        providers: [
          SessionSchedulerService,
          {
            provide: getRepositoryToken(Session),
            useValue: { find: jest.fn() },
          },
          {
            provide: SessionStatusService,
            useValue: { determineSessionStatus: jest.fn() },
          },
          {
            provide: Connection,
            useValue: mockConnection,
          },
          {
            provide: SessionSchedulerConfig,
            useValue: configWithCachingDisabled,
          },
          {
            provide: CACHE_MANAGER,
            useValue: mockCacheManager,
          },
        ],
      }).compile();

      const serviceWithCachingDisabled = moduleRef.get<SessionSchedulerService>(
        SessionSchedulerService,
      );

      await serviceWithCachingDisabled.invalidateSessionCache('123');

      expect(cacheManager.store.keys).not.toHaveBeenCalled();
      expect(cacheManager.del).not.toHaveBeenCalled();
    });
  });
});
