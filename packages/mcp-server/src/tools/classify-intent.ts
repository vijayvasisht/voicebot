import { z } from 'zod';
import { classifyIntent } from '../services/intent-classifier.js';
import type { MCPToolResult } from '@teams-it-bot/shared';

export const classifyIntentSchema = z.object({
  utterance: z.string().min(1).describe('The raw text or speech-to-text transcript from the user'),
  userId: z.string().describe('AAD object ID or UPN of the caller'),
  sessionId: z.string().describe('Unique identifier for this call session'),
  conversationId: z.string().describe('Bot Framework conversation ID'),
});

export type ClassifyIntentArgs = z.infer<typeof classifyIntentSchema>;

export function handleClassifyIntent(args: ClassifyIntentArgs): MCPToolResult {
  const result = classifyIntent(args.utterance);
  return {
    content: [
      {
        type: 'json',
        json: result,
      },
    ],
  };
}
