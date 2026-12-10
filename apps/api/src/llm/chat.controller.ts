import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { chatRequestSchema, type ChatResponse } from '@quarry/contracts';
import { LlmService } from './llm.service.ts';

@Controller('chat')
export class ChatController {
  constructor(private readonly llm: LlmService) {}

  /** Plain chat over OpenCode. Retrieval gets wired in after ingestion. */
  @Post()
  async chat(@Body() body: unknown): Promise<ChatResponse> {
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues);
    }

    return this.llm.complete({
      message: parsed.data.message,
      system: parsed.data.system,
    });
  }
}
