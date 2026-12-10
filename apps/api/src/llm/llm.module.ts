import { Module } from '@nestjs/common';
import { LlmService } from './llm.service.ts';
import { ChatController } from './chat.controller.ts';

@Module({
  controllers: [ChatController],
  providers: [LlmService],
  exports: [LlmService],
})
export class LlmModule {}
