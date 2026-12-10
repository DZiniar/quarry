import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import OpenAI from 'openai';
import type { ChatResponse } from '@quarry/contracts';
import { ENV, type Env } from '../config/env.ts';

export interface CompletionInput {
  message: string;
  system?: string;
}

@Injectable()
export class LlmService {
  readonly model: string;
  private readonly client: OpenAI | null;

  constructor(@Inject(ENV) env: Env) {
    this.model = env.LLM_MODEL;
    this.client = env.OPENCODE_API_KEY
      ? new OpenAI({
          apiKey: env.OPENCODE_API_KEY,
          baseURL: env.OPENCODE_BASE_URL,
          timeout: env.LLM_TIMEOUT_MS,
        })
      : null;
  }

  get configured(): boolean {
    return this.client !== null;
  }

  async complete(input: CompletionInput): Promise<ChatResponse> {
    if (!this.client) {
      throw new ServiceUnavailableException(
        'LLM is not configured: set OPENCODE_API_KEY',
      );
    }

    const messages: OpenAI.ChatCompletionMessageParam[] = [];

    if (input.system) {
      messages.push({ role: 'system', content: input.system });
    }
    messages.push({ role: 'user', content: input.message });

    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
    });

    return {
      text: response.choices[0]?.message.content ?? '',
      model: response.model || this.model,
      usage: response.usage
        ? {
            input: response.usage.prompt_tokens,
            output: response.usage.completion_tokens,
          }
        : undefined,
    };
  }
}
