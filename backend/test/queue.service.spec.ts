import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationChannel, TokenStatus, TriageLevel } from '@prisma/client';
import { QueueService, TRIAGE_PRIORITY } from '../src/queue.service';

describe('QueueService Unit Tests', () => {
  const createMocks = () => {
    const prisma: Record<string, any> = {
      servicePoint: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
      queueToken: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        findUniqueOrThrow: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      notificationLog: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
    };
    prisma.$transaction = jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn(prisma));
    const gateway = { broadcastUpdate: jest.fn() };
    const notifQueue = { add: jest.fn().mockResolvedValue({ id: 'job-1' }) };
    const service = new QueueService(prisma as never, gateway as never, notifQueue as never);
    return { service, prisma, gateway, notifQueue };
  };

  it('computes congestion and estimated wait times accurately', async () => {
    const { service, prisma } = createMocks();
    prisma.servicePoint.findMany.mockResolvedValue([
      { id: 'sp-1', code: 'ED-TRG', name: 'ED Triage', floor: '1F', avgServiceMinutes: 10, activeCounters: 2, congestionThreshold: 2 },
    ]);
    prisma.queueToken.findMany
      .mockResolvedValueOnce([
        { id: 't1', servicePointId: 'sp-1', status: TokenStatus.WAITING },
        { id: 't2', servicePointId: 'sp-1', status: TokenStatus.WAITING },
        { id: 't3', servicePointId: 'sp-1', status: TokenStatus.IN_SERVICE },
      ])
      .mockResolvedValueOnce([]);
    prisma.notificationLog.findMany.mockResolvedValue([]);

    const board = await service.getBoard();
    expect(board.servicePoints[0].waitingCount).toBe(2);
    expect(board.servicePoints[0].inServiceCount).toBe(1);
    expect(board.servicePoints[0].estimatedWaitMinutes).toBe(10);
    expect(board.servicePoints[0].congested).toBe(true);
    expect(board.throughput.congestedCount).toBe(1);
  });

  it('enqueues both SMS and EMAIL notifications when contactEmail is provided', async () => {
    const { service, prisma, notifQueue } = createMocks();
    prisma.servicePoint.findUnique.mockResolvedValue({ id: 'sp-1', code: 'OPD-GEN', name: 'General OPD' });
    prisma.queueToken.create.mockResolvedValue({
      id: 'tok-1',
      tokenNumber: 'OPD-A1B2',
      triage: TriageLevel.URGENT,
      priorityScore: TRIAGE_PRIORITY.URGENT,
      contactPhone: '+91-90000-11111',
      contactEmail: 'patient@example.com',
      servicePoint: { id: 'sp-1', code: 'OPD-GEN', name: 'General OPD' },
    });
    prisma.notificationLog.create
      .mockResolvedValueOnce({ id: 'log-sms' })
      .mockResolvedValueOnce({ id: 'log-email' });

    await service.checkIn({
      patientName: 'Test Patient',
      contactPhone: '+91-90000-11111',
      contactEmail: 'patient@example.com',
      triage: TriageLevel.URGENT,
      servicePointId: 'sp-1',
    });

    expect(notifQueue.add).toHaveBeenCalledTimes(2);
    expect(prisma.notificationLog.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ data: expect.objectContaining({ channel: NotificationChannel.SMS }) }),
    );
    expect(prisma.notificationLog.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ data: expect.objectContaining({ channel: NotificationChannel.EMAIL }) }),
    );
  });

  it('throws BadRequestException when calling next on an empty queue', async () => {
    const { service, prisma } = createMocks();
    prisma.queueToken.findFirst.mockResolvedValue(null);
    await expect(service.callNext('sp-1', 'Counter 1')).rejects.toThrow(BadRequestException);
  });

  it('rejects invalid status transitions or missing tokens on completeToken', async () => {
    const { service, prisma } = createMocks();
    await expect(service.completeToken('tok-1', TokenStatus.WAITING)).rejects.toThrow(BadRequestException);

    prisma.queueToken.findUnique.mockResolvedValue(null);
    await expect(service.completeToken('tok-missing', TokenStatus.COMPLETED)).rejects.toThrow(NotFoundException);

    prisma.queueToken.findUnique.mockResolvedValue({ id: 'tok-done', status: TokenStatus.COMPLETED });
    await expect(service.completeToken('tok-done', TokenStatus.NO_SHOW)).rejects.toThrow(BadRequestException);
  });
});
