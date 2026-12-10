import { Controller, Get } from '@nestjs/common';
import type { HealthResponse } from '@quarry/contracts';
import { HealthService } from './health.service.ts';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  snapshot(): Promise<HealthResponse> {
    return this.health.snapshot();
  }

  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
