// OpenRouter API Service - Using Official SDK
// https://openrouter.ai/docs/quickstart

import { OpenRouter } from '@openrouter/sdk';
import { config } from '../config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

class OpenRouterService {
  private client: OpenRouter | null = null;

  constructor() {
    this.initializeClient();
  }

  private initializeClient(): void {
    const apiKey = config.getApiKey();
    if (!apiKey) {
      this.client = null;
      return;
    }

    this.client = new OpenRouter({
      apiKey,
      httpReferer: window.location.origin,
      appTitle: 'JARVIS AI Operating System',
    });
  }

  setApiKey(key: string): void {
    config.updateApiKey(key);
    this.initializeClient();
  }

  getApiKey(): string | null {
    return config.getApiKey();
  }

  clearApiKey(): void {
    localStorage.removeItem('openrouter_api_key');
    config.reload();
    this.client = null;
  }

  isConfigured(): boolean {
    return config.isConfigured() && this.client !== null;
  }

  async chat(
    messages: ChatMessage[],
    options: {
      stream?: boolean;
      max_tokens?: number;
      temperature?: number;
    } = {}
  ): Promise<string> {
    if (!this.client) {
      throw new Error('OpenRouter API key not configured. Please set your API key in Settings.');
    }

    const jarvisConfig = config.getConfig();

    try {
      // Use the SDK following the official README pattern
      const result = await this.client.chat.send({
        chatRequest: {
          model: jarvisConfig.openrouter.model,
          messages: messages as any,
          max_tokens: options.max_tokens ?? jarvisConfig.openrouter.maxTokens,
          temperature: options.temperature ?? jarvisConfig.openrouter.temperature,
        },
      } as any);

      // Handle streaming response (shouldn't happen here)
      if (result instanceof ReadableStream || (result as any)[Symbol.asyncIterator]) {
        throw new Error('Streaming response received but not expected. Use streamChat() for streaming.');
      }

      // Extract content from response
      const response = result as any;
      if (!response.choices || response.choices.length === 0) {
        throw new Error('No response received from OpenRouter API');
      }

      const content = response.choices[0].message.content;
      
      // Handle both string and array content types
      if (typeof content === 'string') {
        return content;
      } else if (Array.isArray(content)) {
        return content
          .filter((item: any) => item.type === 'text')
          .map((item: any) => item.text)
          .join('');
      }
      
      return '';
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to communicate with OpenRouter API');
    }
  }

  async streamChat(
    messages: ChatMessage[],
    onChunk: (chunk: string) => void,
    options: {
      max_tokens?: number;
      temperature?: number;
    } = {}
  ): Promise<void> {
    if (!this.client) {
      throw new Error('OpenRouter API key not configured. Please set your API key in Settings.');
    }

    const jarvisConfig = config.getConfig();

    try {
      // Use streaming following the official docs pattern
      const stream = await this.client.chat.send({
        chatRequest: {
          model: jarvisConfig.openrouter.model,
          messages: messages as any,
          max_tokens: options.max_tokens ?? jarvisConfig.openrouter.maxTokens,
          temperature: options.temperature ?? jarvisConfig.openrouter.temperature,
          stream: true,
        },
      } as any);

      // Check if it's a ReadableStream or async iterable
      if (stream instanceof ReadableStream) {
        const reader = stream.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value as unknown as AllowSharedBufferSource, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') return;

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  onChunk(typeof content === 'string' ? content : '');
                }
              } catch (e) {
                // Skip invalid JSON
              }
            }
          }
        }
      } else if (stream && typeof (stream as any)[Symbol.asyncIterator] === 'function') {
        // Handle async iterable (EventStream)
        for await (const chunk of stream as any) {
          const content = chunk.choices?.[0]?.delta?.content;
          if (content) {
            onChunk(typeof content === 'string' ? content : '');
          }
        }
      } else {
        throw new Error('Unexpected stream type');
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error('Failed to stream from OpenRouter API');
    }
  }
}

// Singleton instance
export const openRouter = new OpenRouterService();
