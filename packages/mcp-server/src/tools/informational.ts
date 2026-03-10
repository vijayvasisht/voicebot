import { z } from 'zod';
import { isInformationalIntent } from '@teams-it-bot/shared';
import type { MCPToolResult } from '@teams-it-bot/shared';
import { getInformationalResponse } from '../services/informational-handler.js';

export const informationalSchema = z.object({
  intent: z.string().describe('Informational intent (e.g. password_reset, vpn_help)'),
  userId: z.string().describe('AAD object ID or UPN of the caller'),
  sessionId: z.string().describe('Call session ID'),
  entities: z
    .array(
      z.object({
        type: z.string(),
        value: z.string(),
        startIndex: z.number(),
        endIndex: z.number(),
      }),
    )
    .default([])
    .describe('Extracted entities from the utterance'),
  additionalContext: z.string().optional(),
});

export type InformationalArgs = z.infer<typeof informationalSchema>;

export function handleInformational(args: InformationalArgs): MCPToolResult {
  if (!isInformationalIntent(args.intent)) {
    return {
      content: [{ type: 'text', text: `Unknown informational intent: ${args.intent}` }],
      isError: true,
    };
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = getInformationalResponse(args.intent, args.entities as any);
  return {
    content: [{ type: 'json', json: response }],
  };
}
