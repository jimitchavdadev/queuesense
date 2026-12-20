import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PrismaService } from './prisma.module';

export const NOTIFICATION_QUEUE = 'queue-notifications';

@Processor(NOTIFICATION_QUEUE)
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async process(job: Job<{ logId: string; channel: string; recipient: string; message: string }>): Promise<{ delivered: boolean }> {
    await this.prisma.notificationLog.update({
      where: { id: job.data.logId },
      data: { status: 'DELIVERED', sentAt: new Date() },
    });
    this.logger.log(`[${job.data.channel}] Delivered to ${job.data.recipient}: ${job.data.message}`);
    return { delivered: true };
  }
}
