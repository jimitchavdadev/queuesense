import { Controller, Get, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from './prisma.module';
import { AuthModule } from './auth.module';
import { QueueGateway } from './queue.gateway';
import { QueueService } from './queue.service';
import { QueueController } from './queue.controller';
import { NOTIFICATION_QUEUE, NotificationProcessor } from './notification.processor';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'queuesense-api', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT_CLIENT ?? 6383),
      },
    }),
    BullModule.registerQueue({ name: NOTIFICATION_QUEUE }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [HealthController, QueueController],
  providers: [QueueGateway, QueueService, NotificationProcessor],
})
export class AppModule {}
