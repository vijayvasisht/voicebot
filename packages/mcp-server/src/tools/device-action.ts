import { z } from 'zod';
import { isDeviceActionIntent } from '@teams-it-bot/shared';
import type { MCPToolResult } from '@teams-it-bot/shared';
import type { GraphService } from '../services/graph-client.js';

export const deviceActionSchema = z.object({
  intent: z.string().describe('Device action intent (e.g. restart_machine, lock_machine)'),
  deviceId: z.string().describe('Intune managed device ID (GUID) or "my_device" to auto-resolve'),
  userId: z.string().describe('AAD object ID or UPN of the device owner'),
  requestedBy: z.string().describe('AAD UPN of the requester (may differ from owner for helpdesk)'),
  sessionId: z.string().describe('Call session ID for audit trail'),
  justification: z.string().optional().describe('Optional reason for the action'),
});

export type DeviceActionArgs = z.infer<typeof deviceActionSchema>;

export async function handleDeviceAction(
  args: DeviceActionArgs,
  graphService: GraphService,
): Promise<MCPToolResult> {
  if (!isDeviceActionIntent(args.intent)) {
    return {
      content: [{ type: 'text', text: `Unknown device action intent: ${args.intent}` }],
      isError: true,
    };
  }

  // If the caller said "my device" or "my laptop", resolve to their first managed device
  let deviceId = args.deviceId;
  if (!deviceId.match(/^[0-9a-f-]{36}$/i)) {
    try {
      const devices = await graphService.getUserDevices(args.userId);
      if (devices.length === 0) {
        return {
          content: [{ type: 'text', text: 'No managed devices found for this user.' }],
          isError: true,
        };
      }
      deviceId = devices[0].id;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return {
        content: [{ type: 'text', text: `Failed to resolve device: ${message}` }],
        isError: true,
      };
    }
  }

  const result = await graphService.executeDeviceAction(deviceId, args.intent, args.requestedBy);
  return {
    content: [{ type: 'json', json: result }],
    isError: !result.success,
  };
}
