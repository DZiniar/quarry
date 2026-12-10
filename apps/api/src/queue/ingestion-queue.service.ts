import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { INGESTION_QUEUE, type IngestionJob } from '@quarry/contracts';

@Injectable()
export class IngestionQueueService {
  private readonly logger = new Logger(IngestionQueueService.name);

  constructor(
    @InjectQueue(INGESTION_QUEUE) private readonly queue: Queue<IngestionJob>,
  ) {}

  async enqueue(sourceId: string): Promise<string> {
    const job = await this.queue.add(
      'index-source',
      { sourceId },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2_000 },
        removeOnComplete: 100,
        removeOnFail: 500,
      },
    );

    this.logger.log(`Queued ingestion job ${job.id} for source ${sourceId}`);
    return String(job.id);
  }
}
