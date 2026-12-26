import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { NotificationChannel, TokenStatus, TriageLevel } from '@prisma/client';
import { Queue } from 'bullmq';
import { randomBytes } from 'crypto';
import { PrismaService } from './prisma.module';
import { QueueGateway } from './queue.gateway';
import { NOTIFICATION_QUEUE } from './notification.processor';

export const TRIAGE_PRIORITY: Record<TriageLevel, number> = {
  EMERGENCY: 100,
  URGENT: 70,
  STANDARD: 40,
  ROUTINE: 20,
};

@Injectable()
export class QueueService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: QueueGateway,
    @InjectQueue(NOTIFICATION_QUEUE) private readonly notifQueue: Queue,
  ) {}

  async getBoard() {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const [servicePoints, tokens, notifications, todayFinished] = await Promise.all([
      this.prisma.servicePoint.findMany({ orderBy: { code: 'asc' } }),
      this.prisma.queueToken.findMany({
        where: { status: { in: [TokenStatus.WAITING, TokenStatus.CALLED, TokenStatus.IN_SERVICE] } },
        include: { servicePoint: true },
        orderBy: [{ priorityScore: 'desc' }, { checkedInAt: 'asc' }],
      }),
      this.prisma.notificationLog.findMany({ orderBy: { createdAt: 'desc' }, take: 15 }),
      this.prisma.queueToken.findMany({
        where: {
          status: { in: [TokenStatus.COMPLETED, TokenStatus.NO_SHOW] },
          completedAt: { gte: startOfDay },
        },
        select: { status: true, checkedInAt: true, calledAt: true, completedAt: true },
      }),
    ]);

    const analytics = servicePoints.map((sp) => {
      const waiting = tokens.filter((t) => t.servicePointId === sp.id && t.status === TokenStatus.WAITING);
      const active = tokens.filter((t) => t.servicePointId === sp.id && t.status === TokenStatus.IN_SERVICE);
      const estWaitMinutes = Math.round((waiting.length * sp.avgServiceMinutes) / Math.max(sp.activeCounters, 1));
      return {
        ...sp,
        waitingCount: waiting.length,
        inServiceCount: active.length,
        estimatedWaitMinutes: estWaitMinutes,
        congested: waiting.length >= sp.congestionThreshold,
      };
    });

    const completedTokens = todayFinished.filter((t) => t.status === TokenStatus.COMPLETED);
    const noShowCount = todayFinished.filter((t) => t.status === TokenStatus.NO_SHOW).length;
    const waitDurations = completedTokens
      .filter((t) => t.calledAt)
      .map((t) => (t.calledAt!.getTime() - t.checkedInAt.getTime()) / 60000);
    const avgWaitMinutes =
      waitDurations.length > 0
        ? Math.round(waitDurations.reduce((sum, v) => sum + v, 0) / waitDurations.length)
        : Math.round(analytics.reduce((sum, s) => sum + s.estimatedWaitMinutes, 0) / Math.max(analytics.length, 1));

    const throughput = {
      waitingTotal: tokens.filter((t) => t.status === TokenStatus.WAITING).length,
      inServiceTotal: tokens.filter((t) => t.status === TokenStatus.IN_SERVICE).length,
      completedToday: completedTokens.length,
      noShowToday: noShowCount,
      congestedCount: analytics.filter((s) => s.congested).length,
      avgWaitMinutes,
    };

    return { servicePoints: analytics, tokens, notifications, throughput };
  }

  async checkIn(input: {
    patientName: string;
    contactPhone: string;
    contactEmail?: string;
    appointmentCode?: string;
    triage: TriageLevel;
    servicePointId: string;
  }) {
    const sp = await this.prisma.servicePoint.findUnique({ where: { id: input.servicePointId } });
    if (!sp) throw new NotFoundException('Service point not found');

    const prefix = sp.code.split('-')[0];
    let token: Awaited<ReturnType<typeof this.prisma.queueToken.create>> | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const tokenNumber = `${prefix}-${randomBytes(3).toString('hex').toUpperCase()}`;
      try {
        token = await this.prisma.queueToken.create({
          data: {
            tokenNumber,
            patientName: input.patientName.trim(),
            contactPhone: input.contactPhone.trim(),
            contactEmail: input.contactEmail?.trim() || null,
            appointmentCode: input.appointmentCode?.trim() || null,
            triage: input.triage,
            priorityScore: TRIAGE_PRIORITY[input.triage],
            servicePointId: sp.id,
          },
          include: { servicePoint: true },
        });
        break;
      } catch (err: unknown) {
        if ((err as { code?: string })?.code !== 'P2002' || attempt === 4) {
          throw err;
        }
      }
    }
    if (!token) throw new BadRequestException('Failed to allocate unique queue token');

    const msg = `Checked in: Token ${token.tokenNumber} (${token.triage}) at ${sp.name}`;
    await this.enqueueNotification(token.id, NotificationChannel.SMS, token.contactPhone, msg);
    if (token.contactEmail) {
      await this.enqueueNotification(token.id, NotificationChannel.EMAIL, token.contactEmail, msg);
    }
    this.gateway.broadcastUpdate('queue:updated', { action: 'CHECK_IN', tokenNumber: token.tokenNumber });
    return token;
  }

  async callNext(servicePointId: string, counterName: string) {
    const cleanCounter = counterName.trim();
    const updated = await this.prisma.$transaction(async (tx) => {
      for (let attempt = 0; attempt < 5; attempt++) {
        const next = await tx.queueToken.findFirst({
          where: { servicePointId, status: TokenStatus.WAITING },
          orderBy: [{ priorityScore: 'desc' }, { checkedInAt: 'asc' }],
        });
        if (!next) throw new BadRequestException('No waiting patients in this queue');

        const claimed = await tx.queueToken.updateMany({
          where: { id: next.id, status: TokenStatus.WAITING },
          data: { status: TokenStatus.IN_SERVICE, counterName: cleanCounter, calledAt: new Date() },
        });
        if (claimed.count === 1) {
          return tx.queueToken.findUniqueOrThrow({ where: { id: next.id }, include: { servicePoint: true } });
        }
      }
      throw new BadRequestException('Queue contention prevented claiming next patient');
    });

    const msg = `Token ${updated.tokenNumber}: please proceed to ${updated.counterName}`;
    await this.enqueueNotification(updated.id, NotificationChannel.SMS, updated.contactPhone, msg);
    if (updated.contactEmail) {
      await this.enqueueNotification(updated.id, NotificationChannel.EMAIL, updated.contactEmail, msg);
    }
    this.gateway.broadcastUpdate('queue:updated', { action: 'CALL_NEXT', tokenNumber: updated.tokenNumber, counterName: updated.counterName });
    return updated;
  }

  async completeToken(tokenId: string, status: TokenStatus) {
    if (status !== TokenStatus.COMPLETED && status !== TokenStatus.NO_SHOW) {
      throw new BadRequestException('Status must be COMPLETED or NO_SHOW');
    }
    const existing = await this.prisma.queueToken.findUnique({ where: { id: tokenId } });
    if (!existing) throw new NotFoundException('Token not found');
    if (existing.status === TokenStatus.COMPLETED || existing.status === TokenStatus.NO_SHOW) {
      throw new BadRequestException(`Token is already ${existing.status}`);
    }
    const updated = await this.prisma.queueToken.update({
      where: { id: tokenId },
      data: { status, completedAt: new Date() },
      include: { servicePoint: true },
    });
    this.gateway.broadcastUpdate('queue:updated', { action: 'STATUS_CHANGE', tokenNumber: updated.tokenNumber, status });
    return updated;
  }

  private async enqueueNotification(tokenId: string, channel: NotificationChannel, recipient: string, message: string) {
    const log = await this.prisma.notificationLog.create({
      data: { tokenId, channel, recipient, message, status: 'QUEUED' },
    });
    const job = await this.notifQueue.add('send-notification', { logId: log.id, channel, recipient, message }, { attempts: 3 });
    await this.prisma.notificationLog.update({ where: { id: log.id }, data: { jobId: String(job.id) } });
  }
}
