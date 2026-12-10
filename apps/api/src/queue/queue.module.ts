import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { INGESTION_QUEUE } from '@quarry/contracts';
import { ENV, type Env } from '../config/env.ts';
import { redisConnectionFromUrl } from './redis-connection.ts';
import { IngestionProcessor } from './ingestion.processor.ts';
import { IngestionQueueService } from './ingestion-queue.service.ts';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({
        connection: redisConnectionFromUrl(env.REDIS_URL),
        defaultJobOptions: {
          removeOnComplete: 100,
          removeOnFail: 500,
        },
      }),
    }),
    BullModule.registerQueue({ name: INGESTION_QUEUE }),
  ],
  providers: [IngestionProcessor, IngestionQueueService],
  exports: [IngestionQueueService, BullModule],
})
export class QueueModule {}
