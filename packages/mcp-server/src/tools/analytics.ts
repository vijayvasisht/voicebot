import { z } from 'zod';
import type { MCPToolResult } from '@teams-it-bot/shared';
import { logCallSession, getDashboardMetrics } from '../services/analytics-store.js';

export const logCallEventSchema = z.object({
  sessionId: z.string(),
  userId: z.string(),
  userDisplayName: z.string(),
  conversationId: z.string(),
  startTime: z.string().describe('ISO 8601 date string'),
  endTime: z.string().optional(),
  status: z.enum(['ringing', 'active', 'on_hold', 'completed', 'failed']),
  intentsHandled: z.array(
    z.object({
      intent: z.string(),
      timestamp: z.string(),
      resolved: z.boolean(),
    }),
  ),
  escalated: z.boolean(),
  escalationReason: z.string().optional(),
});

export type LogCallEventArgs = z.infer<typeof logCallEventSchema>;

export function handleLogCallEvent(args: LogCallEventArgs): MCPToolResult {
  logCallSession({
    ...args,
    startTime: new Date(args.startTime),
    endTime: args.endTime ? new Date(args.endTime) : undefined,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    intentsHandled: args.intentsHandled.map((h) => ({
      intent: h.intent as any,
      timestamp: new Date(h.timestamp),
      resolved: h.resolved,
    })),
  });
  return { content: [{ type: 'text', text: 'Call event logged successfully.' }] };
}

export const getDashboardMetricsSchema = z.object({
  periodHours: z.number().min(1).max(168).default(24).describe('Lookback window in hours'),
});

export type GetDashboardMetricsArgs = z.infer<typeof getDashboardMetricsSchema>;

export function handleGetDashboardMetrics(args: GetDashboardMetricsArgs): MCPToolResult {
  const metrics = getDashboardMetrics(args.periodHours);
  return { content: [{ type: 'json', json: metrics }] };
}
