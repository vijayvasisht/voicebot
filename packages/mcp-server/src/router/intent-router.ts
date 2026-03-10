import {
  isDeviceActionIntent,
  isInformationalIntent,
  MIN_INTENT_CONFIDENCE,
} from '@teams-it-bot/shared';
import type { IntentClassificationResult, MCPToolResult } from '@teams-it-bot/shared';
import type { GraphService } from '../services/graph-client.js';
import { handleDeviceAction } from '../tools/device-action.js';
import { handleInformational } from '../tools/informational.js';

/**
 * Routes a classified intent to either a Graph API device action
 * or an informational knowledge-base response.
 */
export async function routeIntent(
  classification: IntentClassificationResult,
  userId: string,
  requestedBy: string,
  sessionId: string,
  graphService: GraphService,
): Promise<MCPToolResult> {
  const { intent, confidence, entities } = classification;

  // Below-threshold intents fall through to a human-escalation response
  if (confidence < MIN_INTENT_CONFIDENCE) {
    return {
      content: [
        {
          type: 'json',
          json: {
            escalationRequired: true,
            message:
              "I'm not sure I understood your request. Let me connect you with a live IT support agent.",
            confidence,
            rawIntent: intent,
          },
        },
      ],
    };
  }

  if (isDeviceActionIntent(intent)) {
    // Attempt to extract a device ID entity; fall back to "my_device" for auto-resolution
    const deviceEntity = entities.find((e) => e.type === 'deviceId');
    return handleDeviceAction(
      {
        intent,
        deviceId: deviceEntity?.value ?? 'my_device',
        userId,
        requestedBy,
        sessionId,
        justification: `Requested via voice bot session ${sessionId}`,
      },
      graphService,
    );
  }

  if (isInformationalIntent(intent)) {
    return handleInformational({
      intent,
      userId,
      sessionId,
      entities,
    });
  }

  // Fallback – should never reach here given exhaustive intent lists
  return handleInformational({
    intent: 'general_it_help',
    userId,
    sessionId,
    entities,
  });
}
