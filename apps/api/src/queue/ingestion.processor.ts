import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { INGESTION_QUEUE, type IngestionJob } from '@quarry/contracts';

export interface IngestionResult {
  sourceId: string;
  accepted: true;
}

@Processor(INGESTION_QUEUE, { concurrency: 2 })
export class IngestionProcessor extends WorkerHost {
  private readonly logger = new Logger(IngestionProcessor.name);

  /**
   * The ingestion pipeline (parse -> chunk -> embed -> upsert) plugs in here.
   * For now the worker acknowledges the job so the queue wiring is exercised
   * end to end.
   */
  process(job: Job<IngestionJob>): Promise<IngestionResult> {
    this.logger.log(
      `Received ingestion job ${job.id} for source ${job.data.sourceId}`,
    );
    return Promise.resolve({ sourceId: job.data.sourceId, accepted: true });
  }
}
